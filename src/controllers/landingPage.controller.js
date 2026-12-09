const landingPageService = require('../services/landingPage.service');
const { success, error } = require('../utils/responseBuilder');

async function getLandingPage(req, res) {
  try {
    const result = await landingPageService.getLandingPage(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, 'Failed to retrieve landing page', err);
  }
}

async function updateLandingPage(req, res) {
  try {
    const result = await landingPageService.updateLandingPage(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, 'Failed to update landing page', err);
  }
}

module.exports = { getLandingPage, updateLandingPage };