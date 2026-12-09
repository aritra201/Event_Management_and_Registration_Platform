const crypto = require('crypto');
const { authConfig } = require('../config/config');
const { OTP_PURPOSE } = require('../common/constant');

function hashOtp(plainOtp, purpose) {
  return crypto
    .createHmac('sha256', authConfig.JWT_SECRET)
    .update(`${purpose}:${String(plainOtp)}`)
    .digest('hex');
}

function hashRegistrationOtp(plainOtp) {
  return hashOtp(plainOtp, OTP_PURPOSE.REGISTRATION);
}

function hashPasswordResetOtp(plainOtp) {
  return hashOtp(plainOtp, OTP_PURPOSE.PASSWORD_RESET);
}

function generateRegistrationOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

module.exports = {
  hashOtp,
  hashRegistrationOtp,
  hashPasswordResetOtp,
  generateRegistrationOtp,
};