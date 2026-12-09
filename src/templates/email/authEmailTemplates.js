const { mailFrom } = require('../../config/config');
const { REGISTRATION_OTP_EXPIRY_MINUTES } = require('../../common/constant');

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

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function brandName() {
  return stripEnvQuotes(mailFrom.name) || 'Event Platform';
}

function baseLayout({ title, preheader, innerHtml }) {
  const brand = escapeHtml(brandName());
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5,#6366f1);padding:28px 32px;">
              <p style="margin:0;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#e0e7ff;">${brand}</p>
              <h1 style="margin:8px 0 0;font-size:22px;font-weight:600;color:#ffffff;line-height:1.3;">${escapeHtml(title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">${innerHtml}</td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;">
              <p style="margin:0;font-size:12px;color:#6b7280;line-height:1.5;">
                © ${year} ${brand}. This is an automated message — please do not reply.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function otpBlock(otp) {
  const safe = escapeHtml(otp);
  return `
    <p style="margin:0 0 8px;font-size:14px;color:#374151;">Your verification code</p>
    <div style="display:inline-block;padding:14px 24px;background:#eef2ff;border:1px dashed #6366f1;border-radius:8px;font-size:28px;font-weight:700;letter-spacing:6px;color:#312e81;">${safe}</div>
    <p style="margin:16px 0 0;font-size:13px;color:#6b7280;">Expires in <strong>${REGISTRATION_OTP_EXPIRY_MINUTES} minutes</strong>.</p>
  `;
}

function primaryButton(href, label) {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0 0;">
      <tr>
        <td style="border-radius:8px;background:#4f46e5;">
          <a href="${safeHref}" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">${safeLabel}</a>
        </td>
      </tr>
    </table>
  `;
}

function registrationVerificationEmail(otp) {
  const subject = `Verify your ${brandName()} account`;
  const title = 'Verify your email';
  const preheader = `Your code is ${otp}. It expires in ${REGISTRATION_OTP_EXPIRY_MINUTES} minutes.`;

  const innerHtml = `
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#374151;">
      Thanks for signing up. Enter the code below in the app to activate your account.
    </p>
    ${otpBlock(otp)}
  `;

  const text =
    `Verify your ${brandName()} account\n\n` +
    `Your verification code: ${otp}\n` +
    `Expires in ${REGISTRATION_OTP_EXPIRY_MINUTES} minutes.\n\n` +
    `If you did not create an account, ignore this email.`;

  const html = baseLayout({ title, preheader, innerHtml: innerHtml });

  return { subject, text, html };
}

function passwordResetEmail({ otp, resetUrl }) {
  const subject = `Reset your ${brandName()} password`;
  const title = 'Password reset';
  const preheader = `Use code ${otp} or the link in this email to reset your password.`;

  const safeUrl = resetUrl ? escapeHtml(resetUrl) : '';
  const innerHtml = `
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#374151;">
      We received a request to reset your password. Use the verification code below${resetUrl ? ' or click the button' : ''}.
    </p>
    ${otpBlock(otp)}
    ${resetUrl ? primaryButton(resetUrl, 'Reset password') : ''}
    ${resetUrl ? `<p style="margin:20px 0 0;font-size:12px;color:#6b7280;word-break:break-all;">Or copy this link:<br /><a href="${safeUrl}" style="color:#4f46e5;">${safeUrl}</a></p>` : ''}
    <p style="margin:24px 0 0;font-size:13px;color:#6b7280;">If you did not request a reset, you can safely ignore this email.</p>
  `;

  let text =
    `Reset your ${brandName()} password\n\n` +
    `Verification code: ${otp}\n` +
    `Expires in ${REGISTRATION_OTP_EXPIRY_MINUTES} minutes.\n\n`;
  if (resetUrl) {
    text += `Reset link: ${resetUrl}\n\n`;
  }
  text += `If you did not request this, ignore this email.`;

  const html = baseLayout({ title, preheader, innerHtml });

  return { subject, text, html };
}

module.exports = {
  registrationVerificationEmail,
  passwordResetEmail,
  brandName,
};