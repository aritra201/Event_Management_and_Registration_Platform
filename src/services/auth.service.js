const { Op } = require('sequelize');
const refreshTokenService = require('./refreshToken.service');
const googleTokenVerifier = require('../utils/googleTokenVerifier');
const authHelper = require('../utils/authHelper');
const passwordHelper = require('../utils/password');
const { frontendUrl, node_env } = require('../config/config');
const { users, organizations, registration_otps } = require('../model/init-models');
const constants = require('../common/constant');
const registartionOtpHelper = require('../utils/registartionOtpHelper');
const mailService = require('./mail.service');
const { normalizeCountryCode } = require('../model/dto/phone.dto');

async function login(email, password, req = null) {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    const userByEmail = await users.findOne({
      where: { email: normalizedEmail }
    });

    if (!userByEmail) {
      let err = new Error("Invalid email or password.");
      err.statusCode = 401;
      throw err;
    }

    if (userByEmail.status === constants.USER_STATUS.NOT_VERIFIED) {
      let err = new Error("Please verify your email using the code we sent you before logging in.");
      err.statusCode = 403;
      throw err;
    }

    if (userByEmail.status == constants.USER_STATUS.INACTIVE) {
      let err = new Error("Your account is inactive. Please contact support or check your email for activation instructions.");
      err.statusCode = 403;
      throw err;
    }


    if (googleTokenVerifier.isGoogleOnlyUser(userByEmail)) {
      throw googleTokenVerifier.googleOnlyAccountError();
    }

    const isPasswordValid = await passwordHelper.comparePassword(password, userByEmail.password_hash);
    if (!isPasswordValid) {
      let err = new Error("Invalid email or password.");
      err.statusCode = 401;
      throw err;
    }

    return authHelper.buildAuthenticatedSession(userByEmail, req, 'User Login successful');
  } catch (error) {
    if (error.name === "SequelizeDatabaseError") {
      const err = new Error("Database error during login");
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
}

async function googleAuth({ id_token: idToken }, req = null) {
  try {
    const profile = await googleTokenVerifier.verifyGoogleIdToken(idToken);
    const normalizedEmail = profile.email;

    let user = await users.findOne({
      where: { email: normalizedEmail },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const attributes = {
        google_id: profile.sub,
        auth_provider: 'google',
      };

      user = await users.create({
        first_name: profile.firstName || 'User',
        last_name: profile.lastName || '',
        email: normalizedEmail,
        password_hash: null,
        status: constants.USER_STATUS.ACTIVE,
        attributes,
      });
    } else {
      if (user.status === constants.USER_STATUS.INACTIVE) {
        const err = new Error(
          'Your account is inactive. Please contact support or check your email for activation instructions.'
        );
        err.statusCode = 403;
        throw err;
      }

      const attrs = user.attributes && typeof user.attributes === 'object'
        ? { ...user.attributes }
        : {};

      const existingGoogleId = attrs.google_id ? String(attrs.google_id) : null;

      if (existingGoogleId && existingGoogleId !== profile.sub) {
        const err = new Error(
          'This email is already linked to a different Google account. Sign in with email and password, or use the original Google account.'
        );
        err.statusCode = 409;
        throw err;
      }

      const updates = {};

      if (user.status === constants.USER_STATUS.NOT_VERIFIED) {
        updates.status = constants.USER_STATUS.ACTIVE;
        await registration_otps.update(
          { consumed_at: new Date() },
          {
            where: {
              user_id: user.id,
              purpose: constants.OTP_PURPOSE.REGISTRATION,
              consumed_at: null,
            },
          }
        );
      }

      if (!existingGoogleId) {
        updates.attributes = {
          ...attrs,
          google_id: profile.sub,
          auth_provider: attrs.auth_provider || (user.password_hash ? 'local' : 'google'),
        };
      }

      if (!user.first_name && profile.firstName) {
        updates.first_name = profile.firstName;
      }
      if (!user.last_name && profile.lastName) {
        updates.last_name = profile.lastName;
      }

      if (Object.keys(updates).length > 0) {
        await user.update(updates);
        await user.reload();
      }
    }

    const session = await authHelper.buildAuthenticatedSession(
      user,
      req,
      isNewUser ? 'Account created successfully.' : 'User Login successful'
    );
    session.data.isNewUser = isNewUser;
    return session;
  } catch (error) {
    if (error.name === 'SequelizeDatabaseError') {
      const err = new Error('Database error during Google sign-in');
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
}

async function register(payload) {
  try {
    const {
      organization_name: organizationName,
      email,
      country_code: countryCode,
      phone,
      password,
      description,
      logo_url: logoUrl,
    } = payload;

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedCountryCode = normalizeCountryCode(countryCode);
    const trimmedPhone = phone.trim();

    const existingUser = await users.findOne({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      if (googleTokenVerifier.isGoogleOnlyUser(existingUser)) {
        throw googleTokenVerifier.googleOnlyAccountError();
      }
      const err = new Error('User email already exists');
      err.statusCode = 409;
      throw err;
    }

    const plainOtp = registartionOtpHelper.generateRegistrationOtp();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

    const transaction = await users.sequelize.transaction();
    let newUser;
    let org;

    try {
      newUser = await users.create(
        {
          email: normalizedEmail,
          country_code: normalizedCountryCode,
          phone: trimmedPhone,
          password_hash: await passwordHelper.hashPassword(password),
          status: constants.USER_STATUS.NOT_VERIFIED,
          role_id: constants.ROLE.ORG,
        },
        { transaction }
      );

      org = await organizations.create(
        {
          user_id: newUser.id,
          name: organizationName.trim(),
          description: description?.trim() || null,
          country_code: normalizedCountryCode,
          phone: trimmedPhone,
          logo_url: logoUrl || null,
          status: constants.ORG_STATUS.ACTIVE,
        },
        { transaction }
      );

      await registration_otps.create(
        {
          user_id: newUser.id,
          email: normalizedEmail,
          otp_hash: registartionOtpHelper.hashRegistrationOtp(plainOtp),
          purpose: constants.OTP_PURPOSE.REGISTRATION,
          expires_at: expiresAt,
          attempts: 0,
        },
        { transaction }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }

    await mailService.sendAuthEmailSafely(() =>
      mailService.sendRegistrationVerificationEmail(normalizedEmail, plainOtp)
    );

    const responseData = {
      userId: newUser.id,
      organizationId: org.id,
      email: normalizedEmail,
      organizationName: org.name,
    };

    if (node_env !== 'production' && !mailService.isMailConfigured()) {
      responseData.otp = plainOtp;
    }

    return {
      success: true,
      message:
        'Organization registered. Please check your email for a verification code before logging in.',
      data: responseData,
    };
  } catch (error) {
    if (error.name === 'SequelizeDatabaseError') {
      const err = new Error('Database error during registration');
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
}

async function verifyRegistrationOtp({ email, otp }, req = null) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || user.status !== constants.USER_STATUS.NOT_VERIFIED) {
    const err = new Error('Invalid email or verification code.');
    err.statusCode = 400;
    throw err;
  }

  const otpRecord = await registration_otps.findOne({
    where: {
      user_id: user.id,
      purpose: constants.OTP_PURPOSE.REGISTRATION,
      consumed_at: null,
      expires_at: { [Op.gt]: new Date() },
    },
    order: [['created_at', 'DESC']],
  });

  if (!otpRecord) {
    const err = new Error('Verification code expired or invalid. Request a new code.');
    err.statusCode = 400;
    throw err;
  }

  if (otpRecord.attempts >= constants.REGISTRATION_OTP_MAX_ATTEMPTS) {
    const err = new Error('Too many attempts. Request a new verification code.');
    err.statusCode = 400;
    throw err;
  }

  if (registartionOtpHelper.hashRegistrationOtp(String(otp).trim()) !== otpRecord.otp_hash) {
    await otpRecord.increment('attempts');
    const err = new Error('Invalid verification code.');
    err.statusCode = 400;
    throw err;
  }

  const verifyTx = await users.sequelize.transaction();
  try {
    await otpRecord.update({ consumed_at: new Date() }, { transaction: verifyTx });
    await user.update({ status: constants.USER_STATUS.ACTIVE }, { transaction: verifyTx });
    await verifyTx.commit();
  } catch (e) {
    await verifyTx.rollback();
    throw e;
  }

  const session = await authHelper.buildAuthenticatedSession(user, req, 'Email verified successfully.');
  session.data.publicUserData.email = normalizedEmail;
  session.data.email = normalizedEmail;
  return session;
}

async function resendRegistrationOtp({ email }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || user.status !== constants.USER_STATUS.NOT_VERIFIED) {
    const err = new Error(
      'No pending verification for this email, or the account is already active.'
    );
    err.statusCode = 400;
    throw err;
  }

  await registration_otps.update(
    { consumed_at: new Date() },
    {
      where: {
        user_id: user.id,
        purpose: constants.OTP_PURPOSE.REGISTRATION,
        consumed_at: null,
      },
    }
  );

  const plainOtp = registartionOtpHelper.generateRegistrationOtp();
  const hashedOtp = registartionOtpHelper.hashRegistrationOtp(plainOtp);
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

  await registration_otps.create({
    user_id: user.id,
    email: normalizedEmail,
    otp_hash: hashedOtp,
    purpose: constants.OTP_PURPOSE.REGISTRATION,
    expires_at: expiresAt,
    attempts: 0,
  });

  await mailService.sendAuthEmailSafely(() =>
    mailService.sendRegistrationVerificationEmail(normalizedEmail, plainOtp)
  );

  const responseData = { email: normalizedEmail };
  if (node_env !== 'production' && !mailService.isMailConfigured()) {
    responseData.otp = plainOtp;
  }

  return {
    success: true,
    message: 'A new verification code has been sent to your email.',
    data: responseData,
  };
}

const changePassword = async (req) => {
  try {
    const { current_password, new_password } = req.body;
    const { userId } = req.user;

    const user = await users.findOne({ where: { id: userId } });
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    const isPasswordValid = await passwordHelper.comparePassword(current_password, user.password_hash);
    if (!isPasswordValid) {
      const err = new Error('Current password is incorrect');
      err.statusCode = 400;
      throw err;
    }

    const isSamePassword = await passwordHelper.comparePassword(new_password, user.password_hash);
    if (isSamePassword) {
      const err = new Error('New password must be different from current password');
      err.statusCode = 400;
      throw err;
    }

    user.password_hash = await passwordHelper.hashPassword(new_password);
    await user.save();


    return {
      success: true,
      message: "Password changed successfully",
    };

  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    if (error.name === "SequelizeDatabaseError") {
      const err = new Error(`Database error during password change: ${error.message}`);
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
}

const forgotPassword = async (req) => {
  try {
    const { email } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const userEmail = await users.findOne({
      where: {
        email: normalizedEmail
      },
    });

    if (!userEmail) {
      const err = new Error(
        'Email not found in our system. Please check and try again.'
      );
      err.statusCode = 404;
      throw err;
    }

    if (userEmail.status === constants.USER_STATUS.INACTIVE) {
      const err = new Error(
        'Your account is inactive. Please contact support or check your email for activation instructions.'
      );
      err.statusCode = 400;
      throw err;
    }

    if (userEmail.status === constants.USER_STATUS.NOT_VERIFIED) {
      const err = new Error(
        'Your account is not verified. Please check your email for verification instructions.'
      );
      err.statusCode = 400;
      throw err;
    }

    await registration_otps.update(
      { consumed_at: new Date() },
      {
        where: {
          user_id: userEmail.id,
          purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
          consumed_at: null,
        },
      }
    );

    const plainOtp = registartionOtpHelper.generateRegistrationOtp();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

    await registration_otps.create({
      user_id: userEmail.id,
      email: normalizedEmail,
      otp_hash: registartionOtpHelper.hashPasswordResetOtp(plainOtp),
      purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
      expires_at: expiresAt,
      attempts: 0,
    });

    const resetToken = authHelper.generatePasswordResetToken(userEmail.id, normalizedEmail);
    const resetURL = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}&email=${encodeURIComponent(normalizedEmail)}`;

    await mailService.sendAuthEmailSafely(() =>
      mailService.sendPasswordResetEmail(normalizedEmail, {
        otp: plainOtp,
        resetUrl: resetURL,
      })
    );

    const responseObj = {
      message: 'Check your email for a link or verification code to reset your password.',
      email: normalizedEmail,
    };

    if (node_env !== 'production' && !mailService.isMailConfigured()) {
      responseObj.reset_link = resetURL;
      responseObj.token = resetToken;
      responseObj.otp = plainOtp;
    }

    return {
      success: true,
      message: responseObj.message,
      data: responseObj,
    };
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    if (error.name === 'SequelizeDatabaseError') {
      const err = new Error(
        `Database error during forgot password: ${error.message}`
      );
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
};

async function verifyForgotPasswordOtp({ email, otp }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || user.status !== constants.USER_STATUS.ACTIVE) {
    const err = new Error('Invalid email or verification code.');
    err.statusCode = 400;
    throw err;
  }

  const otpRecord = await registration_otps.findOne({
    where: {
      user_id: user.id,
      purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
      consumed_at: null,
      expires_at: { [Op.gt]: new Date() },
    },
    order: [['created_at', 'DESC']],
  });

  if (!otpRecord) {
    const err = new Error(
      'Verification code expired or invalid. Request a new code.'
    );
    err.statusCode = 400;
    throw err;
  }

  if (otpRecord.attempts >= constants.REGISTRATION_OTP_MAX_ATTEMPTS) {
    const err = new Error(
      'Too many attempts. Request a new verification code.'
    );
    err.statusCode = 400;
    throw err;
  }

  if (registartionOtpHelper.hashPasswordResetOtp(String(otp).trim()) !== otpRecord.otp_hash) {
    await otpRecord.increment('attempts');
    const err = new Error('Invalid verification code.');
    err.statusCode = 400;
    throw err;
  }

  const tx = await users.sequelize.transaction();
  try {
    await otpRecord.update({ consumed_at: new Date() }, { transaction: tx });
    await tx.commit();
  } catch (e) {
    await tx.rollback();
    throw e;
  }

  const resetToken = authHelper.generatePasswordResetToken(user.id, normalizedEmail);

  return {
    success: true,
    message: 'Code verified. You can set a new password.',
    data: {
      token: resetToken,
      email: normalizedEmail,
    },
  };
}

async function resendForgotPasswordOtp({ email }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || user.status !== constants.USER_STATUS.ACTIVE) {
    const err = new Error(
      'No active account found for this email, or reset is not available.'
    );
    err.statusCode = 400;
    throw err;
  }

  await registration_otps.update(
    { consumed_at: new Date() },
    {
      where: {
        user_id: user.id,
        purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
        consumed_at: null,
      },
    }
  );

  const plainOtp = registartionOtpHelper.generateRegistrationOtp();
  const hashedOtp = registartionOtpHelper.hashPasswordResetOtp(plainOtp);
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

  await registration_otps.create({
    user_id: user.id,
    email: normalizedEmail,
    otp_hash: hashedOtp,
    purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
    expires_at: expiresAt,
    attempts: 0,
  });

  const resetToken = authHelper.generatePasswordResetToken(user.id, normalizedEmail);
  const resetURL = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}&email=${encodeURIComponent(normalizedEmail)}`;

  await mailService.sendAuthEmailSafely(() =>
    mailService.sendPasswordResetEmail(normalizedEmail, {
      otp: plainOtp,
      resetUrl: resetURL,
    })
  );

  const responseData = { email: normalizedEmail };
  if (node_env !== 'production' && !mailService.isMailConfigured()) {
    responseData.otp = plainOtp;
    responseData.reset_link = resetURL;
  }

  return {
    success: true,
    message: 'A new verification code has been sent to your email.',
    data: responseData,
  };
}

const resetPassword = async (req) => {
  try {
    const { token, new_password } = req.body;

    const decoded = authHelper.verifyPasswordResetToken(token);

    const user = await users.findOne({
      where: {
        id: decoded.userId,
        email: decoded.email,
        status: constants.USER_STATUS.ACTIVE,
      },
    });

    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.password_hash) {
      const isSamePassword = await passwordHelper.comparePassword(new_password, user.password_hash);
      if (isSamePassword) {
        const err = new Error('New password must be different from your current password');
        err.statusCode = 400;
        throw err;
      }
    }

    user.password_hash = await passwordHelper.hashPassword(new_password);
    await user.save();

    await refreshTokenService.revokeAllUserSessions(user.id);

    return {
      success: true,
      message: 'Password reset successfully',
    };
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    if (error.name === 'SequelizeDatabaseError') {
      const err = new Error(`Database error during password reset: ${error.message}`);
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
};

const refreshToken = async (req) => {
  try {
    const { refreshToken: refreshTokenFromBody } = req.body;
    const result = await refreshTokenService.refreshAccessToken(refreshTokenFromBody);

    return {
      success: true,
      message: result.message,
      data: {
        user: result.user,
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
      },
    };
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    if (error.name === 'SequelizeDatabaseError') {
      const err = new Error(`Database error during refresh token: ${error.message}`);
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
};

const logout = async (req) => {
  try {
    const { refreshToken: refreshTokenFromBody, accessToken } = req.body;
    return await refreshTokenService.logoutSession(refreshTokenFromBody, accessToken);
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    if (error.name === 'SequelizeDatabaseError') {
      const err = new Error(`Database error during logout: ${error.message}`);
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
};

module.exports = {
  login,
  googleAuth,
  register,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  verifyForgotPasswordOtp,
  resendForgotPasswordOtp,
  changePassword,
  forgotPassword,
  resetPassword,
  refreshToken,
  logout,
};