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

module.exports = { createEvent, listEvents, getEventById, updateEvent, deleteEvent };