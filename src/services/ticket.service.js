const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const axios = require('axios');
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

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

/** Full ticket card PNG (SVG rasterized by Cloudinary on upload). */
async function generateTicketPngCard(ticket) {
  const qrDataUrl = await QRCode.toDataURL(ticket.qrPayload, {
    width: 280,
    margin: 1,
    errorCorrectionLevel: 'M',
  });

  const lines = [
    ticket.eventName,
    ticket.fullName,
    `Ticket: ${ticket.ticketCategory}`,
    `ID: ${ticket.registrationCode}`,
  ];
  if (ticket.dateLine) lines.push(`Date: ${ticket.dateLine}`);
  if (ticket.timeLine) lines.push(`Time: ${ticket.timeLine}`);
  if (ticket.location) lines.push(`Location: ${ticket.location}`);

  const textNodes = lines
    .map((line, i) => {
      const y = 72 + i * 22;
      return `<text x="200" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#111827">${escapeXml(line)}</text>`;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="400" height="560" viewBox="0 0 400 560">
  <rect width="400" height="560" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <text x="200" y="40" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#312e81">Event Ticket</text>
  ${textNodes}
  <image x="60" y="260" width="280" height="280" xlink:href="${qrDataUrl}" />
  <text x="200" y="545" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#64748b">Scan to open your ticket</text>
</svg>`;

  return Buffer.from(svg, 'utf8');
}

async function fetchStoredTicketBuffer(url) {
  const res = await axios.get(url, { responseType: 'arraybuffer' });
  return Buffer.from(res.data);
}

async function renderTicket(registrationCode, format = 'pdf') {
  const row = await registrations.findOne({
    where: { registration_code: registrationCode },
    attributes: ['ticket_png_url', 'ticket_pdf_url'],
  });

  if (format === 'png' && row?.ticket_png_url) {
    const buffer = await fetchStoredTicketBuffer(row.ticket_png_url);
    return {
      buffer,
      contentType: 'image/png',
      filename: `${registrationCode}.png`,
      redirectUrl: row.ticket_png_url,
    };
  }

  if (format !== 'png' && row?.ticket_pdf_url) {
    const buffer = await fetchStoredTicketBuffer(row.ticket_pdf_url);
    return {
      buffer,
      contentType: 'application/pdf',
      filename: `${registrationCode}.pdf`,
      redirectUrl: row.ticket_pdf_url,
    };
  }

  const ticket = await loadTicketData(registrationCode);

  if (format === 'png') {
    const buffer = await generateTicketPngCard(ticket);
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

module.exports = {
  renderTicket,
  loadTicketData,
  generateTicketPdf,
  generateTicketPngCard,
  buildQrPayload,
};