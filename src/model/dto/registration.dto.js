const { param, query } = require('express-validator');
const { REGISTRATION_STATUS } = require('../../common/constant');

const registrationIdParamValidation = [
  param('registrationId').isInt({ min: 1 }).withMessage('Invalid registration id'),
];

const listRegistrationsQueryValidation = [
  query('q').optional().trim().isLength({ max: 255 }),
  query('ticket_category_id').optional().isInt({ min: 1 }).toInt(),
  query('status')
    .optional()
    .trim()
    .isIn(Object.values(REGISTRATION_STATUS))
    .withMessage('Invalid status'),
  query('from').optional().isISO8601().toDate(),
  query('to').optional().isISO8601().toDate(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('sort')
    .optional()
    .trim()
    .isIn([
      'created_at',
      '-created_at',
      'created_at:asc',
      'created_at:desc',
      'full_name',
      '-full_name',
    ]),
];

module.exports = {
  registrationIdParamValidation,
  listRegistrationsQueryValidation,
};