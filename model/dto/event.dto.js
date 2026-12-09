const { body, param, query } = require('express-validator');
const { EVENT_MODE, EVENT_STATUS } = require('../../common/constant');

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

const listEventsQueryValidation = [
  query('status')
    .optional()
    .trim()
    .isIn(Object.values(EVENT_STATUS))
    .withMessage('Invalid status filter'),

  query('q').optional().trim().isLength({ max: 255 }),

  query('when')
    .optional()
    .trim()
    .isIn(['upcoming', 'past'])
    .withMessage('when must be upcoming or past'),

  query('page').optional().isInt({ min: 1 }).toInt(),

  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const eventIdParamValidation = [
  param('eventId').isInt({ min: 1 }).withMessage('Invalid event id'),
];

module.exports = {
  createEventValidation,
  listEventsQueryValidation,
  eventIdParamValidation,
};