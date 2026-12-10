const { body, param, query } = require('express-validator');

const slugParamValidation = [
  param('slug')
    .trim()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage('Invalid event slug'),
];

const publicRegisterValidation = [
  body('ticket_category_id').isInt({ min: 1 }).withMessage('Invalid ticket category'),
  body('answers').isObject().withMessage('answers must be an object'),
];

const registrationCodeParamValidation = [
  param('registrationCode')
    .trim()
    .matches(/^EVT-[A-Z0-9]{8}$/)
    .withMessage('Invalid registration code'),
];

const ticketFormatQueryValidation = [
  query('format')
    .optional()
    .trim()
    .isIn(['pdf', 'png'])
    .withMessage('format must be pdf or png'),
];

module.exports = {
  slugParamValidation,
  publicRegisterValidation,
  registrationCodeParamValidation,
  ticketFormatQueryValidation,
};