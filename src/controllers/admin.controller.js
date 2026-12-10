const adminService = require('../services/admin.service');
const { success, error } = require('../utils/responseBuilder');

function handleError(res, err, fallback) {
  if (err.statusCode === 400) return error.badRequest(res, err.message);
  if (err.statusCode === 404) return error.notFound(res, err.message);
  return error.internal(res, fallback, err);
}

async function listOrganizations(req, res) {
  try {
    const result = await adminService.listOrganizations(req);
    return success.paginated(res, result.data, result.pagination, result.message);
  } catch (err) {
    return handleError(res, err, 'Failed to list organizations');
  }
}

async function updateOrganizationStatus(req, res) {
  try {
    const result = await adminService.updateOrganizationStatus(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to update organization');
  }
}

async function listEvents(req, res) {
  try {
    const result = await adminService.listEvents(req);
    return success.paginated(res, result.data, result.pagination, result.message);
  } catch (err) {
    return handleError(res, err, 'Failed to list events');
  }
}

async function takeDownEvent(req, res) {
  try {
    const result = await adminService.takeDownEvent(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to take down event');
  }
}

async function getStats(req, res) {
  try {
    const result = await adminService.getPlatformStats();
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to load stats');
  }
}

module.exports = {
  listOrganizations,
  updateOrganizationStatus,
  listEvents,
  takeDownEvent,
  getStats,
};