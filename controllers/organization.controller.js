const organizationService = require('../services/organization.service');
const { success, error } = require('../utils/responseBuilder');

async function getMe(req, res) {
  try {
    const result = await organizationService.getMe(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, 'Failed to retrieve organization profile', err);
  }
}

async function updateMe(req, res) {
  try {
    const result = await organizationService.updateMe(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, 'Failed to update organization profile', err);
  }
}

module.exports = { getMe, updateMe };