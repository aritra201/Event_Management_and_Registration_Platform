const { body } = require('express-validator');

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

  body('phone')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Phone cannot be empty')
    .matches(/^[+]?[0-9\s-]{7,15}$/)
    .withMessage('Please provide a valid phone number'),

  body('logo_url')
    .optional({ values: 'null' })
    .custom((value) => value === null || value === '' || /^https?:\/\/.+/i.test(value))
    .withMessage('Logo URL must be valid'),
];

module.exports = { updateOrganizationValidation };