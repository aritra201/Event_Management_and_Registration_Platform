const { events } = require('../model/init-models');
const { error } = require('../utils/responseBuilder');

/**
 * Requires loadOrganization first. Sets req.event; 404 if not owned by req.org.
 */
async function ownsEvent(req, res, next) {
  try {
    if (!req.org?.id) {
      return error.forbidden(res, 'Organization context required');
    }

    const eventId = req.params.eventId;
    if (!eventId) {
      return error.badRequest(res, 'Event id is required');
    }

    const event = await events.findOne({
      where: {
        id: eventId,
        organization_id: req.org.id,
      },
    });

    if (!event) {
      return error.notFound(res, 'Event not found');
    }

    req.event = event;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { ownsEvent };