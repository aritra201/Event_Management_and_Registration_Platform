const dashboardService = require('../services/dashboard.service');
const { success, error } = require('../utils/responseBuilder');

async function getSummary(req, res) {
  try {
    const result = await dashboardService.getSummary(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return error.internal(res, 'Failed to load dashboard summary', err);
  }
}

module.exports = { getSummary };