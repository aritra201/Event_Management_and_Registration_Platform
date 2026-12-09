const { body } = require('express-validator');

const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .trim()
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
];

const passwordRules = (field = 'password') =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number');

const registerValidation = [
  body('organization_name')
    .trim()
    .notEmpty()
    .withMessage('Organization name is required')
    .isLength({ min: 2, max: 255 })
    .withMessage('Organization name must be between 2 and 255 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone is required')
    .matches(/^[+]?[0-9\s-]{7,15}$/)
    .withMessage('Please provide a valid phone number'),

  passwordRules('password'),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be at most 2000 characters'),

  body('logo_url')
    .optional({ values: 'falsy' })
    .trim()
    .isURL()
    .withMessage('Logo URL must be valid'),
];

const changePasswordValidation = [
  body('current_password')
    .trim()
    .notEmpty()
    .withMessage('Current password is required')
    .isLength({ min: 6 })
    .withMessage('Current password must be at least 6 characters long'),

  body('new_password')
    .trim()
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),

  body('confirm_password')
    .trim()
    .notEmpty()
    .withMessage('Confirm password is required')
    .isLength({ min: 6 })
    .withMessage('Confirm password must be at least 6 characters long'),
];

const forgotPasswordValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

const resetPasswordValidation = [
  body('token')
    .trim()
    .notEmpty()
    .withMessage('Token is required'),

  body('new_password')
    .trim()
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),

  body('confirm_password')
    .trim()
    .notEmpty()
    .withMessage('Confirm password is required')
    .isLength({ min: 6 })
    .withMessage('Confirm password must be at least 6 characters long'),
];

const googleAuthValidation = [
  body('id_token')
    .trim()
    .notEmpty()
    .withMessage('Google ID token is required')
    .isLength({ min: 20 })
    .withMessage('Invalid Google ID token'),
];

const refreshTokenValidation = [
  body('refreshToken')
    .trim()
    .notEmpty()
    .withMessage('Refresh token is required')
    .isLength({ min: 10 })
    .withMessage('Invalid refresh token format'),
];

const resendRegistrationOtpValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

const verifyRegistrationOtpValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('otp')
    .trim()
    .notEmpty()
    .withMessage('Verification code is required')
    .isLength({ min: 6, max: 6 })
    .withMessage('Verification code must be 6 digits')
    .matches(/^\d{6}$/)
    .withMessage('Verification code must be numeric'),
];

const verifyForgotPasswordOtpValidation = verifyRegistrationOtpValidation;
const resendForgotPasswordOtpValidation = resendRegistrationOtpValidation;

const logoutValidation = [
  body('refreshToken')
    .trim()
    .notEmpty()
    .withMessage('Refresh token is required')
    .isLength({ min: 10 })
    .withMessage('Invalid refresh token format'),

  body('accessToken')
    .optional()
    .trim()
    .isLength({ min: 10 })
    .withMessage('Invalid access token format'),
];

module.exports = {
  loginValidation,
  registerValidation,
  verifyRegistrationOtpValidation,
  resendRegistrationOtpValidation,
  verifyForgotPasswordOtpValidation,
  resendForgotPasswordOtpValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  googleAuthValidation,
  refreshTokenValidation,
  logoutValidation
};
