require('dotenv').config();
const { sequelize } = require('../src/model/init-models');

async function main() {
  await sequelize.query(`
    ALTER TABLE registrations
    ADD COLUMN IF NOT EXISTS ticket_png_url VARCHAR(512),
    ADD COLUMN IF NOT EXISTS ticket_pdf_url VARCHAR(512);
  `);
  console.log('Done: ticket_png_url, ticket_pdf_url on registrations');
  await sequelize.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});