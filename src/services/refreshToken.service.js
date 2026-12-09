const { Op } = require('sequelize');
const { authConfig } = require('../config/config');
const authHelper = require('../utils/authHelper');
const { USER_STATUS } = require('../common/constant');
const { refresh_tokens, users } = require('../model/init-models');

function createAuthError(message, statusCode = 401) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function buildTokenClaims(user) {
  return {
    userId: user.id,
    email: user.email,
    role: user.role_id ?? null,
  };
}

function generateTokenPair(user) {
  const claims = buildTokenClaims(user);
  const accessToken = authHelper.generateAccessToken(claims);
  const refreshToken = authHelper.generateRefreshToken(claims);
  const refreshTokenExpiry = authHelper.calculateTokenExpiry(authConfig.JWT_REFRESH_EXPIRY);

  return { accessToken, refreshToken, refreshTokenExpiry };
}

function getDeviceInfo(req) {
  return req?.headers?.['user-agent'] || 'Unknown device';
}

async function createRefreshTokenRecord(userId, refreshTokenValue, req = null, transaction = null) {
  const refreshTokenExpiry = authHelper.calculateTokenExpiry(authConfig.JWT_REFRESH_EXPIRY);

  return refresh_tokens.create(
    {
      user_id: userId,
      token: refreshTokenValue,
      device_info: getDeviceInfo(req),
      expires_at: refreshTokenExpiry,
    },
    { transaction }
  );
}

async function findActiveTokenRecord(tokenValue, userId = null) {
  const where = {
    token: tokenValue,
    is_revoked: false,
    expires_at: { [Op.gt]: new Date() },
  };

  if (userId) {
    where.user_id = userId;
  }

  return refresh_tokens.findOne({ where });
}

async function hasActiveSession(userId) {
  const count = await refresh_tokens.count({
    where: {
      user_id: userId,
      is_revoked: false,
      expires_at: { [Op.gt]: new Date() },
    },
  });

  return count > 0;
}

async function cleanupExpiredToken(tokenValue) {
  try {
    await refresh_tokens.destroy({
      where: {
        token: tokenValue,
        is_revoked: false,
      },
    });
  } catch (cleanupError) {
    console.error('Error cleaning up expired refresh token:', cleanupError);
  }
}

async function revokeTokenByValue(tokenValue, userId = null, transaction = null) {
  const where = {
    token: tokenValue,
    is_revoked: false,
  };

  if (userId) {
    where.user_id = userId;
  }

  return refresh_tokens.update(
    {
      is_revoked: true,
      revoked_at: new Date(),
    },
    { where, transaction }
  );
}

async function revokeAllUserSessions(userId, transaction = null) {
  return refresh_tokens.update(
    {
      is_revoked: true,
      revoked_at: new Date(),
    },
    {
      where: {
        user_id: userId,
        is_revoked: false,
      },
      transaction,
    }
  );
}

async function resolveIsOnBoarded() {
  return false;
}

function decodeRefreshToken(refreshTokenValue) {
  try {
    return authHelper.verifyRefreshToken(refreshTokenValue);
  } catch (jwtError) {
    if (jwtError.name === 'TokenExpiredError') {
      return {
        decoded: authHelper.verifyRefreshTokenIgnoreExpiration(refreshTokenValue),
        jwtExpired: true,
      };
    }

    throw jwtError;
  }
}

async function handlePossibleTokenReuse(refreshTokenValue, decoded) {
  if (!decoded?.userId || decoded?.tokenType !== 'refresh') {
    return false;
  }

  const existingRecord = await refresh_tokens.findOne({
    where: {
      user_id: decoded.userId,
      token: refreshTokenValue,
    },
  });

  if (!existingRecord) {
    return false;
  }

  if (existingRecord.is_revoked || existingRecord.expires_at <= new Date()) {
    await revokeAllUserSessions(decoded.userId);
    return true;
  }

  return false;
}

async function rotateTokenRecord(tokenRecord, user, refreshTokenValue) {
  const { accessToken, refreshToken, refreshTokenExpiry } = generateTokenPair(user);
  const sequelize = refresh_tokens.sequelize;
  const transaction = await sequelize.transaction();

  try {
    const [revokedCount] = await refresh_tokens.update(
      {
        is_revoked: true,
        revoked_at: new Date(),
      },
      {
        where: {
          id: tokenRecord.id,
          token: refreshTokenValue,
          is_revoked: false,
        },
        transaction,
      }
    );

    if (revokedCount === 0) {
      await transaction.rollback();
      return null;
    }

    await refresh_tokens.create(
      {
        user_id: user.id,
        token: refreshToken,
        device_info: tokenRecord.device_info || getDeviceInfo(null),
        expires_at: refreshTokenExpiry,
      },
      { transaction }
    );

    await transaction.commit();

    return { accessToken, refreshToken };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function refreshAccessToken(refreshTokenValue) {
  if (!refreshTokenValue) {
    throw createAuthError('Refresh token is required', 400);
  }

  let decoded;
  let jwtExpired = false;

  try {
    const result = decodeRefreshToken(refreshTokenValue);
    if (result?.decoded) {
      decoded = result.decoded;
      jwtExpired = result.jwtExpired;
    } else {
      decoded = result;
    }
  } catch {
    throw createAuthError('Invalid refresh token');
  }

  if (decoded?.tokenType !== 'refresh') {
    throw createAuthError('Invalid token type');
  }

  if (jwtExpired) {
    await cleanupExpiredToken(refreshTokenValue);
    throw createAuthError('Refresh token expired');
  }

  const tokenRecord = await findActiveTokenRecord(refreshTokenValue, decoded.userId);

  if (!tokenRecord) {
    const staleRecord = await refresh_tokens.findOne({
      where: {
        token: refreshTokenValue,
        user_id: decoded.userId,
      },
    });

    if (staleRecord?.is_revoked) {
      await revokeAllUserSessions(decoded.userId);
      throw createAuthError('Refresh token reuse detected. Please sign in again.');
    }

    if (staleRecord && staleRecord.expires_at <= new Date()) {
      await cleanupExpiredToken(refreshTokenValue);
      throw createAuthError('Refresh token expired');
    }

    const reuseDetected = await handlePossibleTokenReuse(refreshTokenValue, decoded);
    if (reuseDetected) {
      throw createAuthError('Refresh token reuse detected. Please sign in again.');
    }

    throw createAuthError('Token has been invalidated or expired');
  }

  const user = await users.findOne({
    where: {
      id: decoded.userId,
      status: USER_STATUS.ACTIVE,
    },
  });

  if (!user) {
    await revokeTokenByValue(refreshTokenValue, decoded.userId);
    throw createAuthError('User not found or inactive');
  }

  const { accessToken, refreshToken } =
    (await rotateTokenRecord(tokenRecord, user, refreshTokenValue)) || {};

  if (!accessToken || !refreshToken) {
    const reuseDetected = await handlePossibleTokenReuse(refreshTokenValue, decoded);
    if (reuseDetected) {
      throw createAuthError('Refresh token reuse detected. Please sign in again.');
    }
    throw createAuthError('Token has been invalidated or expired');
  }

  const isOnBoarded = await resolveIsOnBoarded();
  const { password_hash, ...publicUserData } = user.toJSON();

  return {
    success: true,
    message: 'Token refreshed successfully',
    user: {
      ...publicUserData,
      isOnBoarded,
    },
    tokens: {
      accessToken,
      refreshToken,
    },
  };
}

async function logoutSession(refreshTokenValue, accessToken = null) {
  if (!refreshTokenValue) {
    throw createAuthError('Refresh token is required', 400);
  }

  let userId = null;

  if (accessToken) {
    try {
      const decodedAccess = authHelper.verifyAccessTokenIgnoreExpiration(accessToken);
      userId = decodedAccess.userId;
    } catch (tokenError) {
      console.log('Failed to decode access token:', tokenError.message);
    }
  }

  if (!userId) {
    try {
      const decodedRefresh = authHelper.verifyRefreshTokenIgnoreExpiration(refreshTokenValue);
      userId = decodedRefresh.userId;
    } catch (tokenError) {
      console.log('Failed to decode refresh token:', tokenError.message);
    }
  }

  if (!userId) {
    throw createAuthError('Unable to determine user from provided tokens', 400);
  }

  const sequelize = refresh_tokens.sequelize;
  const transaction = await sequelize.transaction();

  try {
    const [updatedCount] = await refresh_tokens.update(
      {
        is_revoked: true,
        revoked_at: new Date(),
      },
      {
        where: {
          user_id: userId,
          token: refreshTokenValue,
          is_revoked: false,
        },
        transaction,
      }
    );

    if (updatedCount === 0) {
      throw createAuthError('Token not found or already revoked', 404);
    }

    await transaction.commit();

    return {
      success: true,
      message: 'Logged out successfully',
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}


module.exports = {
  createRefreshTokenRecord,
  findActiveTokenRecord,
  hasActiveSession,
  cleanupExpiredToken,
  revokeTokenByValue,
  revokeAllUserSessions,
  refreshAccessToken,
  logoutSession,
};
