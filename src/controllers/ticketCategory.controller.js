const ticketCategoryService = require('../services/ticketCategory.service');
const { success, error } = require('../utils/responseBuilder');

function handleError(res, err, fallback) {
  if (err.statusCode === 400) return error.badRequest(res, err.message);
  if (err.statusCode === 404) return error.notFound(res, err.message);
  if (err.statusCode === 409) return error.conflict(res, err.message);
  return error.internal(res, fallback, err);
}

async function listCategories(req, res) {
  try {
    const result = await ticketCategoryService.listCategories(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to list ticket categories');
  }
}

async function createCategory(req, res) {
  try {
    const result = await ticketCategoryService.createCategory(req);
    return success.created(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to create ticket category');
  }
}

async function updateCategory(req, res) {
  try {
    const result = await ticketCategoryService.updateCategory(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to update ticket category');
  }
}

async function deleteCategory(req, res) {
  try {
    const result = await ticketCategoryService.deleteCategory(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to delete ticket category');
  }
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};