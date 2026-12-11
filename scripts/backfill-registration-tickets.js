/**
 * Upload PNG/PDF tickets to Cloudinary for existing registrations (missing URLs).
 * Run: node scripts/backfill-registration-tickets.js [optionalRegistrationCode]
 */
require('dotenv').config();
const { Op } = require('sequelize');
const { registrations, sequelize } = require('../src/model/init-models');
const { provisionCloudinaryTickets } = require('../src/services/registrationTicket.service');

async function main() {
  const code = process.argv[2];
  const where = code
    ? { registration_code: code }
    : {
        [Op.or]: [{ ticket_png_url: null }, { ticket_pdf_url: null }],
      };

  const rows = await registrations.findAll({
    where,
    attributes: ['registration_code'],
    order: [['id', 'ASC']],
  });

  if (!rows.length) {
    console.log('No registrations to backfill.');
    await sequelize.close();
    return;
  }

  for (const row of rows) {
    try {
      await provisionCloudinaryTickets(row.registration_code);
      console.log('OK', row.registration_code);
    } catch (err) {
      console.error('FAIL', row.registration_code, err.message);
    }
  }

  await sequelize.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});