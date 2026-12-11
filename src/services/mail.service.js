const nodemailer = require('nodemailer');
const { nodemailerConfig, mailFrom, node_env } = require('../config/config');
const {
  registrationVerificationEmail,
  passwordResetEmail,
} = require('../templates/email/authEmailTemplates');
const { registrationConfirmationEmail } = require('../templates/email/eventEmailTemplates');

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
  const template = registrationVerificationEmail(otp);
  return sendMail({ to, ...template });
}

async function sendPasswordResetEmail(to, { otp, resetUrl }) {
  const template = passwordResetEmail({ otp, resetUrl });
  return sendMail({ to, ...template });
}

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

async function sendRegistrationConfirmationEmailSafely(payload) {
  const { to, ...templateData } = payload;
  if (!isMailConfigured()) {
    if (node_env !== 'production') {
      console.warn(
        '[mail] SMTP not configured — registration confirmation not sent (dev only).',
      );
    }
    return { sent: false, skipped: true };
  }

  try {
    const template = registrationConfirmationEmail(templateData);
    await sendMail({ to, ...template });
    return { sent: true };
  } catch (err) {
    console.error('[mail] registration confirmation failed', err);
    return { sent: false, error: err };
  }
}

module.exports = {
  isMailConfigured,
  sendRegistrationVerificationEmail,
  sendPasswordResetEmail,
  sendAuthEmailSafely,
  sendRegistrationConfirmationEmailSafely,
};