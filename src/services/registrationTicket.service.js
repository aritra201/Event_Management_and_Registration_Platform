const { registrations } = require('../model/init-models');
const { uploadTicketAsset } = require('./upload.service');
const {
  loadTicketData,
  generateTicketPdf,
  generateTicketPngCard,
} = require('./ticket.service');

function cloudinaryConfigured() {
  return Boolean(process.env.CLOUDINARY_URL?.trim());
}

function ticketPublicIds(slug, registrationCode) {
  const base = `event-tickets/${slug}/${registrationCode}`;
  return {
    pngPublicId: `${base}/card`,
    pdfPublicId: `${base}/ticket`,
    folder: 'event-tickets',
  };
}

/**
 * Generate ticket assets, upload to Cloudinary, QR on the ticket points at the hosted PNG
 * so scanning on mobile opens the ticket image directly.
 *
 * @param {string} registrationCode
 * @returns {Promise<{ ticket_png_url: string, ticket_pdf_url: string } | null>}
 */
async function provisionCloudinaryTickets(registrationCode) {
  if (!cloudinaryConfigured()) {
    console.warn('[ticket] CLOUDINARY_URL not set — skipping ticket upload');
    return null;
  }

  const ticket = await loadTicketData(registrationCode);
  const { pngPublicId, pdfPublicId, folder } = ticketPublicIds(
    ticket.eventSlug,
    ticket.registrationCode,
  );

  // Pass 1: upload assets (QR temporarily points at confirmation page).
  const passOneQr = ticket.qrPayload;
  const pdfBuffer1 = await generateTicketPdf({ ...ticket, qrPayload: passOneQr });
  const pngBuffer1 = await generateTicketPngCard({ ...ticket, qrPayload: passOneQr });

  const pdfUploaded = await uploadTicketAsset(pdfBuffer1, {
    folder,
    publicId: pdfPublicId,
    resourceType: 'raw',
    format: 'pdf',
  });
  const pngUploaded = await uploadTicketAsset(pngBuffer1, {
    folder,
    publicId: pngPublicId,
    resourceType: 'image',
    format: 'png',
  });

  const scanTarget = pngUploaded.url;

  // Pass 2: rewrite tickets so embedded QR opens the Cloudinary PNG (full ticket on phone).
  const pdfBuffer2 = await generateTicketPdf({ ...ticket, qrPayload: scanTarget });
  const pngBuffer2 = await generateTicketPngCard({ ...ticket, qrPayload: scanTarget });

  const [pdfFinal, pngFinal] = await Promise.all([
    uploadTicketAsset(pdfBuffer2, {
      folder,
      publicId: pdfPublicId,
      resourceType: 'raw',
      format: 'pdf',
    }),
    uploadTicketAsset(pngBuffer2, {
      folder,
      publicId: pngPublicId,
      resourceType: 'image',
      format: 'png',
    }),
  ]);

  const urls = {
    ticket_pdf_url: pdfFinal.url,
    ticket_png_url: pngFinal.url,
  };

  await registrations.update(urls, {
    where: { registration_code: registrationCode },
  });

  return urls;
}

module.exports = {
  provisionCloudinaryTickets,
  cloudinaryConfigured,
};