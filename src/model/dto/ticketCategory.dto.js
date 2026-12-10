const { body, param } = require('express-validator');

const categoryIdParamValidation = [param('categoryId').isInt({ min: 1 })];

const createTicketCategoryValidation = [
  body('name').trim().notEmpty().isLength({ min: 1, max: 100 }),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
  body('quantity').isInt({ min: 1 }).withMessage('quantity must be at least 1'),
  body('is_active').optional().isBoolean(),
];

const updateTicketCategoryValidation = [
  body('name').optional().trim().notEmpty().isLength({ min: 1, max: 100 }),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
  body('quantity').optional().isInt({ min: 1 }).withMessage('quantity must be at least 1'),
  body('is_active').optional().isBoolean(),
];

module.exports = {
  categoryIdParamValidation,
  createTicketCategoryValidation,
  updateTicketCategoryValidation,
};