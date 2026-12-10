const orgRegistrationService = require('../services/orgRegistration.service');
const { success, error } = require('../utils/responseBuilder');

function handleError(res, err, fallback) {
  if (err.statusCode === 400) return error.badRequest(res, err.message);
  if (err.statusCode === 404) return error.notFound(res, err.message);
  return error.internal(res, fallback, err);
}

async function listRegistrations(req, res) {
  try {
    const result = await orgRegistrationService.listRegistrations(req);
    return success.paginated(res, result.data, result.pagination, result.message);
  } catch (err) {
    return handleError(res, err, 'Failed to list registrations');
  }
}

async function getRegistration(req, res) {
  try {
    const result = await orgRegistrationService.getRegistrationById(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to retrieve registration');
  }
}

async function cancelRegistration(req, res) {
  try {
    const result = await orgRegistrationService.cancelRegistration(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to cancel registration');
  }
}

async function exportRegistrations(req, res) {
  try {
    const { csv, filename } = await orgRegistrationService.exportRegistrationsCsv(req);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (err) {
    return handleError(res, err, 'Failed to export registrations');
  }
}

module.exports = {
  listRegistrations,
  getRegistration,
  cancelRegistration,
  exportRegistrations,
};