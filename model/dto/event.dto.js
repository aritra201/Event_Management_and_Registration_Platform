const { body } = require('express-validator');
const { EVENT_MODE } = require('../../common/constant');

const createEventValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Event name is required')
    .isLength({ min: 3, max: 255 })
    .withMessage('Event name must be between 3 and 255 characters'),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description is too long'),

  body('category')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 80 }),

  body('mode')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(Object.values(EVENT_MODE))
    .withMessage('Invalid event mode'),
];

module.exports = { createEventValidation };