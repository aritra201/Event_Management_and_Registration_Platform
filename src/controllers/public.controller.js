const publicService = require('../services/public.service');
const registrationService = require('../services/registration.service');
const ticketService = require('../services/ticket.service');
const { success, error } = require('../utils/responseBuilder');

function handleError(res, err, fallback) {
  if (err.statusCode === 404) return error.notFound(res, err.message);
  if (err.statusCode === 409) return error.conflict(res, err.message);
  if (err.statusCode === 422) return error.validation(res, err.message, err.errors);
  if (err.statusCode === 400) return error.badRequest(res, err.message);
  return error.internal(res, fallback, err);
}

async function getPublicEvent(req, res) {
  try {
    const result = await publicService.getEventBySlug(req.params.slug);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to load event');
  }
}

async function register(req, res) {
  try {
    const result = await registrationService.registerForPublicEvent(req.params.slug, req.body);
    return success.created(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Registration failed');
  }
}

async function getRegistration(req, res) {
  try {
    const result = await registrationService.getRegistrationConfirmation(req.params.registrationCode);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return handleError(res, err, 'Failed to load registration');
  }
}

async function downloadTicket(req, res) {
  try {
    const format = req.query.format || 'pdf';
    const { buffer, contentType, filename, redirectUrl } = await ticketService.renderTicket(
      req.params.registrationCode,
      format
    );

    if (req.query.redirect === '1' && redirectUrl) {
      return res.redirect(302, redirectUrl);
    }

    const disposition =
      req.query.disposition === 'inline' ? 'inline' : 'attachment';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    return res.status(200).send(buffer);
  } catch (err) {
    return handleError(res, err, 'Failed to generate ticket');
  }
}

module.exports = {
  getPublicEvent,
  register,
  getRegistration,
  downloadTicket,
};