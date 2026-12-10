const { customAlphabet } = require('nanoid');

const alphabet = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 8);

function generateRegistrationCode() {
  return `EVT-${alphabet()}`;
}

async function generateUniqueRegistrationCode(RegistrationsModel, transaction = null) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateRegistrationCode();
    const existing = await RegistrationsModel.findOne({
      where: { registration_code: code },
      transaction,
    });
    if (!existing) return code;
  }
  const err = new Error('Could not generate a unique registration code');
  err.statusCode = 500;
  throw err;
}

module.exports = { generateRegistrationCode, generateUniqueRegistrationCode };