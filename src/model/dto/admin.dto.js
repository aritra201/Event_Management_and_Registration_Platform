const { body, param, query } = require('express-validator');
const { ORG_STATUS, EVENT_STATUS } = require('../../common/constant');

const listOrganizationsQueryValidation = [
  query('q').optional().trim().isLength({ max: 255 }),
  query('status')
    .optional()
    .trim()
    .isIn(Object.values(ORG_STATUS))
    .withMessage('Invalid status'),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const listEventsQueryValidation = [
  query('q').optional().trim().isLength({ max: 255 }),
  query('status')
    .optional()
    .trim()
    .isIn(Object.values(EVENT_STATUS))
    .withMessage('Invalid status'),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const orgIdParamValidation = [param('orgId').isInt({ min: 1 })];

const eventIdParamValidation = [param('eventId').isInt({ min: 1 })];

const updateOrganizationStatusValidation = [
  body('status')
    .trim()
    .isIn(Object.values(ORG_STATUS))
    .withMessage('status must be active or inactive'),
];

module.exports = {
  listOrganizationsQueryValidation,
  listEventsQueryValidation,
  orgIdParamValidation,
  eventIdParamValidation,
  updateOrganizationStatusValidation,
};