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

module.exports = { createEvent };