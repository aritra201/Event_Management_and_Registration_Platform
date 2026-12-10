const formFieldService = require('../services/formField.service');
const { success, error } = require('../utils/responseBuilder');

function handleError(res, err, fallback) {
  if (err.statusCode === 400) return error.badRequest(res, err.message);
  if (err.statusCode === 404) return error.notFound(res, err.message);
  if (err.statusCode === 409) return error.conflict(res, err.message);
  return error.internal(res, fallback, err);
}

async function listFields(req, res) {
  try {
    const result = await formFieldService.listFields(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to list form fields');
  }
}

async function getPresets(req, res) {
  try {
    const result = await formFieldService.getPresets();
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to load presets');
  }
}

async function createField(req, res) {
  try {
    const result = await formFieldService.createField(req);
    return success.created(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to create form field');
  }
}

async function updateField(req, res) {
  try {
    const result = await formFieldService.updateField(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to update form field');
  }
}

async function deleteField(req, res) {
  try {
    const result = await formFieldService.deleteField(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to delete form field');
  }
}

async function reorderFields(req, res) {
  try {
    const result = await formFieldService.reorderFields(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to reorder form fields');
  }
}

module.exports = {
  listFields,
  getPresets,
  createField,
  updateField,
  deleteField,
  reorderFields,
};