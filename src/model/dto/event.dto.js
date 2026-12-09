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

const optionalUrl = (field) =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .isURL()
    .withMessage(`${field} must be a valid URL`);

const updateEventValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Event name must be between 3 and 255 characters'),

  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 5000 }),

  body('category').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),

  body('mode')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(Object.values(EVENT_MODE)),

  body('venue').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),

  optionalUrl('online_link'),
  optionalUrl('banner_url'),
  optionalUrl('logo_url'),

  body('start_date').optional({ values: 'falsy' }).isISO8601().toDate(),
  body('end_date').optional({ values: 'falsy' }).isISO8601().toDate(),

  body('start_time').optional({ values: 'falsy' }).matches(/^\d{2}:\d{2}(:\d{2})?$/),
  body('end_time').optional({ values: 'falsy' }).matches(/^\d{2}:\d{2}(:\d{2})?$/),

  body('organizer_name').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
  body('contact_email').optional({ values: 'falsy' }).isEmail(),
  body('contact_phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),

  body('registration_start_at').optional({ values: 'falsy' }).isISO8601().toDate(),
  body('registration_end_at').optional({ values: 'falsy' }).isISO8601().toDate(),

  body('max_registrations').optional({ values: 'falsy' }).isInt({ min: 1 }),
];

module.exports = {
  createEventValidation,
  listEventsQueryValidation,
  eventIdParamValidation,
  updateEventValidation,
};