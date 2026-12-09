const nodemailer = require('nodemailer');
const { nodemailerConfig, mailFrom, node_env } = require('../config/config');
const { REGISTRATION_OTP_EXPIRY_MINUTES } = require('../common/constant');

let transporter;

function stripEnvQuotes(value) {
  if (value == null || value === '') return value;
  const trimmed = String(value).trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function isMailConfigured() {
  const user = stripEnvQuotes(nodemailerConfig.auth?.user);
  const pass = stripEnvQuotes(nodemailerConfig.auth?.pass);
  return Boolean(nodemailerConfig.host && user && pass && mailFrom?.address);
}

function getTransporter() {
  if (!isMailConfigured()) {
    const err = new Error(
      'SMTP is not configured (MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM_ADDRESS, MAIL_FROM_NAME)'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: nodemailerConfig.host,
      port: Number(nodemailerConfig.port) || 587,
      secure: nodemailerConfig.secure === true,
      auth: {
        user: stripEnvQuotes(nodemailerConfig.auth.user),
        pass: stripEnvQuotes(nodemailerConfig.auth.pass),
      },
    });
  }

  return transporter;
}

function fromHeader() {
  const name = stripEnvQuotes(mailFrom.name) || 'Event Platform';
  const address = stripEnvQuotes(mailFrom.address);
  return `"${name}" <${address}>`;
}

async function sendMail({ to, subject, text, html }) {
  const transport = getTransporter();
  return transport.sendMail({
    from: fromHeader(),
    to,
    subject,
    text,
    html,
  });
}

async function sendRegistrationVerificationEmail(to, otp) {
  const subject = 'Verify your Event Platform account';
  const text =
    `Your verification code is: ${otp}\n\n` +
    `It expires in ${REGISTRATION_OTP_EXPIRY_MINUTES} minutes.\n\n` +
    `If you did not create an account, you can ignore this email.`;

  const html = `
    <p>Your verification code is:</p>
    <p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p>
    <p>This code expires in <strong>${REGISTRATION_OTP_EXPIRY_MINUTES} minutes</strong>.</p>
    <p>If you did not create an account, you can ignore this email.</p>
  `;

  return sendMail({ to, subject, text, html });
}

async function sendPasswordResetEmail(to, { otp, resetUrl }) {
  const subject = 'Reset your Event Platform password';
  const text =
    `You requested a password reset.\n\n` +
    `Verification code: ${otp}\n` +
    `Expires in ${REGISTRATION_OTP_EXPIRY_MINUTES} minutes.\n\n` +
    (resetUrl ? `Or reset using this link:\n${resetUrl}\n\n` : '') +
    `If you did not request this, ignore this email.`;

  const html = `
    <p>You requested a password reset.</p>
    <p>Verification code:</p>
    <p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p>
    <p>Expires in <strong>${REGISTRATION_OTP_EXPIRY_MINUTES} minutes</strong>.</p>
    ${
      resetUrl
        ? `<p><a href="${resetUrl}">Click here to reset your password</a></p>`
        : ''
    }
    <p>If you did not request this, ignore this email.</p>
  `;

  return sendMail({ to, subject, text, html });
}

/**
 * Sends auth email; in development skips throw if SMTP missing (caller may return otp in API).
 */
async function sendAuthEmailSafely(sendFn) {
  if (!isMailConfigured()) {
    if (node_env !== 'production') {
      console.warn('[mail] SMTP not configured — email not sent (dev only).');
      return { sent: false, skipped: true };
    }
    const err = new Error('Email service is not configured');
    err.statusCode = 503;
    throw err;
  }

  await sendFn();
  return { sent: true };
}

module.exports = {
  isMailConfigured,
  sendRegistrationVerificationEmail,
  sendPasswordResetEmail,
  sendAuthEmailSafely,
};