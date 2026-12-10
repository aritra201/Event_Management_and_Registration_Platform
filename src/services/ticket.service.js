const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const {
  registrations,
  events,
  ticket_categories,
} = require('../model/init-models');
const { REGISTRATION_STATUS } = require('../common/constant');
const { frontendUrl } = require('../config/config');

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function buildQrPayload(slug, registrationCode) {
  const base = (frontendUrl || '').replace(/\/$/, '');
  if (base && slug) {
    return `${base}/event/${slug}/confirmation/${registrationCode}`;
  }
  return registrationCode;
}

async function loadTicketData(registrationCode) {
  const row = await registrations.findOne({
    where: { registration_code: registrationCode },
    include: [
      {
        model: events,
        as: 'event',
        attributes: ['name', 'slug', 'start_date', 'end_date', 'start_time', 'end_time', 'venue', 'online_link'],
      },
      {
        model: ticket_categories,
        as: 'ticket_category',
        attributes: ['name'],
      },
    ],
  });

  if (!row) {
    throw httpError(404, 'Registration not found');
  }

  if (row.status !== REGISTRATION_STATUS.CONFIRMED) {
    throw httpError(400, 'Ticket is not available for cancelled registrations');
  }

  const data = row.toJSON();
  const event = data.event;
  const dateLine = [event.start_date, event.end_date && event.end_date !== event.start_date ? event.end_date : null]
    .filter(Boolean)
    .join(' – ');
  const timeLine = [event.start_time, event.end_time].filter(Boolean).join(' – ');
  const location = event.venue || event.online_link || '';

  return {
    registrationCode: data.registration_code,
    fullName: data.full_name,
    email: data.email,
    eventName: event.name,
    eventSlug: event.slug,
    ticketCategory: data.ticket_category?.name || 'Ticket',
    dateLine,
    timeLine,
    location,
    qrPayload: buildQrPayload(event.slug, data.registration_code),
  };
}

async function generateTicketPdf(ticket) {
  const qrBuffer = await QRCode.toBuffer(ticket.qrPayload, {
    type: 'png',
    margin: 1,
    width: 280,
    errorCorrectionLevel: 'M',
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A6', margin: 36 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(16).text('Event Ticket', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(12).text(ticket.eventName, { align: 'center' });
    doc.moveDown();

    doc.fontSize(10);
    doc.text(`Name: ${ticket.fullName}`);
    doc.text(`Ticket: ${ticket.ticketCategory}`);
    doc.text(`ID: ${ticket.registrationCode}`);
    if (ticket.dateLine) doc.text(`Date: ${ticket.dateLine}`);
    if (ticket.timeLine) doc.text(`Time: ${ticket.timeLine}`);
    if (ticket.location) doc.text(`Location: ${ticket.location}`);

    doc.moveDown();
    const imageX = (doc.page.width - 120) / 2;
    doc.image(qrBuffer, imageX, doc.y, { width: 120 });
    doc.moveDown(8);
    doc.fontSize(8).fillColor('#555555').text('Present this QR code at check-in.', { align: 'center' });

    doc.end();
  });
}

async function generateTicketPng(ticket) {
  return QRCode.toBuffer(ticket.qrPayload, {
    type: 'png',
    margin: 2,
    width: 400,
    errorCorrectionLevel: 'M',
  });
}

async function renderTicket(registrationCode, format = 'pdf') {
  const ticket = await loadTicketData(registrationCode);

  if (format === 'png') {
    const buffer = await generateTicketPng(ticket);
    return {
      buffer,
      contentType: 'image/png',
      filename: `${ticket.registrationCode}.png`,
    };
  }

  const buffer = await generateTicketPdf(ticket);
  return {
    buffer,
    contentType: 'application/pdf',
    filename: `${ticket.registrationCode}.pdf`,
  };
}

module.exports = { renderTicket, loadTicketData };