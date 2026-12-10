const { body, param } = require('express-validator');
const { FIELD_TYPE, CHOICE_FIELD_TYPES } = require('../../common/constant');

const fieldIdParamValidation = [param('fieldId').isInt({ min: 1 })];

const createFormFieldValidation = [
  body('label').trim().notEmpty().isLength({ min: 1, max: 255 }),
  body('type').trim().isIn(FIELD_TYPE),
  body('placeholder').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
  body('is_required').optional().isBoolean(),
  body('options').optional().isArray(),
  body('validation').optional().isObject(),
  body('field_key').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
];

const updateFormFieldValidation = [
  body('label').optional().trim().notEmpty().isLength({ min: 1, max: 255 }),
  body('type').optional().trim().isIn(FIELD_TYPE),
  body('placeholder').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
  body('is_required').optional().isBoolean(),
  body('options').optional().isArray(),
  body('validation').optional().isObject(),
];

const reorderFormFieldsValidation = [
  body('orderedIds').isArray({ min: 1 }),
  body('orderedIds.*').isInt({ min: 1 }),
];

function validateChoiceFieldRules(type, options) {
  if (!CHOICE_FIELD_TYPES.includes(type)) {
    if (options && options.length > 0) {
      const err = new Error('options are only allowed for dropdown, radio, or checkbox fields');
      err.statusCode = 400;
      throw err;
    }
    return;
  }
  if (!Array.isArray(options) || options.length < 1) {
    const err = new Error('dropdown, radio, and checkbox fields need at least one option');
    err.statusCode = 400;
    throw err;
  }
}

module.exports = {
  fieldIdParamValidation,
  createFormFieldValidation,
  updateFormFieldValidation,
  reorderFormFieldsValidation,
  validateChoiceFieldRules,
};