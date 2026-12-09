const authService = require('../services/auth.service');
const { success, error } = require('../utils/responseBuilder');

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await authService.login(email, password, req);
    return success.ok(res, result.message || 'Login successful', result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 401) {
      return error.unauthorized(res, err.message);
    }
    if (err.statusCode === 403) {
      return error.forbidden(res, err.message);
    }
    return error.internal(res, "Login failed", err);
  }
};

const googleAuth = async (req, res) => {
  try {
    const result = await authService.googleAuth(req.body, req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 401) {
      return error.unauthorized(res, err.message);
    }
    if (err.statusCode === 403) {
      return error.forbidden(res, err.message);
    }
    if (err.statusCode === 409) {
      return error.conflict(res, err.message);
    }
    if (err.statusCode === 503) {
      return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, 'Google sign-in failed', err);
  }
};

const register = async (req, res) => {
  try {
    const result = await authService.register(req.body);
    return success.created(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 409) {
      return error.conflict(res, err.message);
    }
    if (err.statusCode === 503) {
      return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, "Registration failed", err);
  }
};

const verifyRegistrationOtp = async (req, res) => {
  try {
    const result = await authService.verifyRegistrationOtp(req.body, req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    return error.internal(res, 'Email verification failed', err);
  }
};

const resendRegistrationOtp = async (req, res) => {
  try {
    const result = await authService.resendRegistrationOtp(req.body);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 503) {
      return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, 'Could not resend verification code', err);
  }
};

const resendForgotPasswordOtp = async (req, res) => {
  try {
    const result = await authService.resendForgotPasswordOtp(req.body);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 503) {
      return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, 'Could not resend verification code', err);
  }
};

const verifyForgotPasswordOtp = async (req, res) => {
  try {
    const result = await authService.verifyForgotPasswordOtp(req.body);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    return error.internal(res, 'Verification failed', err);
  }
};

const changePassword = async (req, res) => {
  try {
    const result = await authService.changePassword(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, "Change password failed", err);
  }
};

const forgotPassword = async (req, res) => {
  try {
    const result = await authService.forgotPassword(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    if (err.statusCode === 503) {
      return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, "Forgot password failed", err);
  }
};

const resetPassword = async (req, res) => {
  try {
    const result = await authService.resetPassword(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, "Reset password failed", err);
  }
};

const refreshToken = async (req, res) => {
  try {
    const result = await authService.refreshToken(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 401) {
      return error.unauthorized(res, err.message);
    }
    return error.internal(res, "Refresh token failed", err);
  }
};

const logout = async (req, res) => {
  try {
    const result = await authService.logout(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, "Logout failed", err);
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