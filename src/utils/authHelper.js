const crypto = require('crypto');
const { authConfig } = require("../config/config");
const jwt = require('jsonwebtoken');
const constants = require('../common/constant');

function generatePasswordResetToken(userId, email) {
  return jwt.sign(
    { userId, email, purpose: constants.OTP_PURPOSE.PASSWORD_RESET },
    authConfig.JWT_SECRET,
    { expiresIn: `${constants.PASSWORD_RESET_TOKEN_EXPIRY_HOURS}h` }
  );
}

function verifyPasswordResetToken(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, authConfig.JWT_SECRET);
  } catch {
    const err = new Error('Invalid or expired reset token');
    err.statusCode = 400;
    throw err;
  }

  if (
    decoded.purpose !== constants.OTP_PURPOSE.PASSWORD_RESET ||
    !decoded.userId ||
    !decoded.email
  ) {
    const err = new Error('Invalid reset token');
    err.statusCode = 400;
    throw err;
  }

  return decoded;
}

async function buildAuthenticatedSession(user, req, message = 'User Login successful') {
  const refreshTokenService = require('../services/refreshToken.service');
  const { users } = require('../model/init-models');

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role_id,
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  await refreshTokenService.createRefreshTokenRecord(user.id, refreshToken, req);

  const freshUser = await users.findByPk(user.id);
  const { password_hash, ...publicUserData } = freshUser.toJSON();

  return {
    success: true,
    message,
    data: {
      publicUserData,
      accessToken,
      refreshToken,
      userId: user.id,
      email: user.email,
    },
  };
}

function generateRefreshToken({ userId, email, role }) {
  const refreshToken = jwt.sign(
    { userId, email, role, tokenType: 'refresh', jti: crypto.randomUUID() },
    authConfig.JWT_SECRET_REFRESH,
    { expiresIn: authConfig.JWT_REFRESH_EXPIRY }
  );

  return refreshToken;
}

function generateAccessToken({ userId, email, role }) {
  const accessToken = jwt.sign({ userId, email, role }, authConfig.JWT_SECRET, {
    expiresIn: authConfig.JWT_ACCESS_EXPIRY,
  });

  return accessToken;
}

function verifyAccessTokenIgnoreExpiration(token) {
  return jwt.verify(token, authConfig.JWT_SECRET, { ignoreExpiration: true });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, authConfig.JWT_SECRET_REFRESH);
}

function verifyRefreshTokenIgnoreExpiration(token) {
  return jwt.verify(token, authConfig.JWT_SECRET_REFRESH, { ignoreExpiration: true });
}

// Calculate token expiry based on config
function calculateTokenExpiry(expiryString) {
  const expiry = new Date();

  if (expiryString.endsWith('d')) {
    expiry.setDate(expiry.getDate() + parseInt(expiryString));
  } else if (expiryString.endsWith('h')) {
    expiry.setHours(expiry.getHours() + parseInt(expiryString));
  } else if (expiryString.endsWith('m')) {
    expiry.setMinutes(expiry.getMinutes() + parseInt(expiryString));
  } else {
    expiry.setDate(expiry.getDate() + 30);
  }

  return expiry;
}

module.exports = {
  buildAuthenticatedSession,
  verifyPasswordResetToken,
  generatePasswordResetToken,
  generateRefreshToken,
  generateAccessToken,
  verifyAccessTokenIgnoreExpiration,
  verifyRefreshToken,
  verifyRefreshTokenIgnoreExpiration,
  calculateTokenExpiry,
};
