function registrationConfirmationEmail({ fullName, eventName, registrationCode, categoryName, eventDate, venue, onlineLink }) {
  const when = eventDate || 'See event page for schedule';
  const where = venue || onlineLink || 'See event page for location';

  const subject = `Registration confirmed — ${eventName}`;
  const text = [
    `Hi ${fullName},`,
    '',
    `You're registered for ${eventName}.`,
    `Registration ID: ${registrationCode}`,
    `Ticket: ${categoryName}`,
    `When: ${when}`,
    `Where: ${where}`,
    '',
    'We look forward to seeing you there.',
  ].join('\n');

  const html = `
    <p>Hi ${fullName},</p>
    <p>You're registered for <strong>${eventName}</strong>.</p>
    <ul>
      <li><strong>Registration ID:</strong> ${registrationCode}</li>
      <li><strong>Ticket:</strong> ${categoryName}</li>
      <li><strong>When:</strong> ${when}</li>
      <li><strong>Where:</strong> ${where}</li>
    </ul>
    <p>We look forward to seeing you there.</p>
  `;

  return { subject, text, html };
}

module.exports = { registrationConfirmationEmail };