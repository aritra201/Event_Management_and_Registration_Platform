const eventService = require('../services/event.service');
const { success, error } = require('../utils/responseBuilder');

async function createEvent(req, res) {
  try {
    const result = await eventService.createEvent(req);
    return success.created(res, result.message, result.data);
  } catch (err) {
    return error.internal(res, 'Failed to create event', err);
  }
}

async function listEvents(req, res) {
  try {
    const result = await eventService.listEvents(req);
    return success.paginated(res, result.data, result.pagination, result.message);
  } catch (err) {
    return error.internal(res, 'Failed to list events', err);
  }
}

async function getEventById(req, res) {
  try {
    const result = await eventService.getEventById(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return error.internal(res, 'Failed to retrieve event', err);
  }
}

async function updateEvent(req, res) {
  try {
    const result = await eventService.updateEvent(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    return error.internal(res, 'Failed to update event', err);
  }
}

async function deleteEvent(req, res) {
  try {
    const result = await eventService.deleteEvent(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return error.internal(res, 'Failed to delete event', err);
  }
}

async function publishEvent(req, res) {
  try {
    const result = await eventService.publishEvent(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400 && err.missing) {
      return res.status(400).json({
        success: false,
        message: err.message,
        data: { missing: err.missing },
      });
    }
    if (err.statusCode === 400) return error.badRequest(res, err.message);
    return error.internal(res, 'Failed to publish event', err);
  }
}

async function unpublishEvent(req, res) {
  try {
    const result = await eventService.unpublishEvent(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) return error.badRequest(res, err.message);
    return error.internal(res, 'Failed to unpublish event', err);
  }
}

async function closeRegistrations(req, res) {
  try {
    const result = await eventService.closeRegistrations(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return error.internal(res, 'Failed to close registrations', err);
  }
}

async function reopenRegistrations(req, res) {
  try {
    const result = await eventService.reopenRegistrations(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return error.internal(res, 'Failed to reopen registrations', err);
  }
}

async function cancelEvent(req, res) {
  try {
    const result = await eventService.cancelEvent(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 400) return error.badRequest(res, err.message);
    return error.internal(res, 'Failed to cancel event', err);
  }
}

async function getEventStats(req, res) {
  try {
    const result = await eventService.getEventStats(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    return error.internal(res, 'Failed to load event stats', err);
  }
}

async function previewEvent(req, res) {
  try {
    const publicService = require('../services/public.service');
    const result = await publicService.getPreviewForOwner(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 404) return error.notFound(res, err.message);
    return error.internal(res, 'Failed to load preview', err);
  }
}

module.exports = {
  createEvent,
  listEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  publishEvent,
  unpublishEvent,
  closeRegistrations,
  reopenRegistrations,
  cancelEvent,
  previewEvent,
  getEventStats,
};