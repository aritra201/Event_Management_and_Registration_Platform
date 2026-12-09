const { body } = require('express-validator');

const countryCodeRule = (field, { required = false } = {}) => {
  let chain = body(field).trim();
  if (required) {
    chain = chain.notEmpty().withMessage('Country code is required');
  } else {
    chain = chain.optional();
  }
  return chain
    .matches(/^\+\d{1,4}$/)
    .withMessage('Country code must be like +91, +1, +44');
};

const localPhoneRule = (field, { required = false } = {}) => {
  let chain = body(field).trim();
  if (required) {
    chain = chain.notEmpty().withMessage('Phone is required');
  } else {
    chain = chain.optional();
  }
  return chain
    .matches(/^[0-9]{7,15}$/)
    .withMessage('Phone must be 7–15 digits (no country code)');
};

function normalizeCountryCode(value) {
  if (value == null || value === '') return null;
  const trimmed = String(value).trim();
  return trimmed.startsWith('+') ? trimmed : `+${trimmed}`;
}

module.exports = { countryCodeRule, localPhoneRule, normalizeCountryCode };