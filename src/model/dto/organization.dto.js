const { body } = require('express-validator');
const { countryCodeRule, localPhoneRule } = require('./phone.dto');

const updateOrganizationValidation = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),

  body('description')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be at most 2000 characters'),

  countryCodeRule('country_code', { required: false }),
  localPhoneRule('phone', { required: false }),

  body('logo_url')
    .optional({ values: 'null' })
    .custom((value) => value === null || value === '' || /^https?:\/\/.+/i.test(value))
    .withMessage('Logo URL must be valid'),
];

module.exports = { updateOrganizationValidation };