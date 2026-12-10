const landingPageService = require('../services/landingPage.service');
const { success, error } = require('../utils/responseBuilder');

function handleLandingError(res, err, fallbackMessage) {
  if (err.statusCode === 400) {
    return error.badRequest(res, err.message);
  }
  if (err.statusCode === 404) {
    return error.notFound(res, err.message);
  }
  return error.internal(res, fallbackMessage, err);
}

async function getLandingPage(req, res) {
  try {
    const result = await landingPageService.getLandingPage(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleLandingError(res, err, 'Failed to retrieve landing page');
  }
}

async function updateLandingPage(req, res) {
  try {
    const result = await landingPageService.updateLandingPage(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleLandingError(res, err, 'Failed to update landing page');
  }
}

async function addSection(req, res) {
  try {
    const result = await landingPageService.addSection(req);
    return success.created(res, result.message, result.data);
  } catch (err) {
    return handleLandingError(res, err, 'Failed to add section');
  }
}

async function updateSection(req, res) {
  try {
    const result = await landingPageService.updateSection(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleLandingError(res, err, 'Failed to update section');
  }
}

async function deleteSection(req, res) {
  try {
    const result = await landingPageService.deleteSection(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleLandingError(res, err, 'Failed to delete section');
  }
}

async function reorderSections(req, res) {
  try {
    const result = await landingPageService.reorderSections(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleLandingError(res, err, 'Failed to reorder sections');
  }
}

module.exports = {
  getLandingPage,
  updateLandingPage,
  addSection,
  updateSection,
  deleteSection,
  reorderSections,
};