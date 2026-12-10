const { Op } = require('sequelize');
const { events, registrations, ticket_categories } = require('../model/init-models');
const { EVENT_STATUS, REGISTRATION_STATUS } = require('../common/constant');
const { serializeEvent } = require('./event.service');

function compactEventSummary(event) {
  const base = serializeEvent(event);
  return {
    id: base.id,
    name: base.name,
    slug: base.slug,
    status: base.status,
    start_date: base.start_date,
    end_date: base.end_date,
    start_time: base.start_time,
    end_time: base.end_time,
  };
}

async function getSummary(req) {
  const orgId = req.org.id;
  const today = new Date().toISOString().slice(0, 10);

  const totalEvents = await events.count({ where: { organization_id: orgId } });

  const activeEvents = await events.count({
    where: {
      organization_id: orgId,
      status: EVENT_STATUS.PUBLISHED,
      end_date: { [Op.gte]: today },
    },
  });

  const orgEventIds = await events.findAll({
    where: { organization_id: orgId },
    attributes: ['id'],
    raw: true,
  });
  const eventIds = orgEventIds.map((e) => e.id);

  let totalRegistrations = 0;
  if (eventIds.length > 0) {
    totalRegistrations = await registrations.count({
      where: {
        event_id: { [Op.in]: eventIds },
        status: REGISTRATION_STATUS.CONFIRMED,
      },
    });
  }

  const upcomingEvents = await events.findAll({
    where: {
      organization_id: orgId,
      start_date: { [Op.gte]: today },
    },
    order: [['start_date', 'ASC']],
    limit: 5,
  });

  const pastEvents = await events.findAll({
    where: {
      organization_id: orgId,
      end_date: { [Op.lt]: today },
    },
    order: [['end_date', 'DESC']],
    limit: 5,
  });

  let recentRegistrations = [];
  if (eventIds.length > 0) {
    const recentRows = await registrations.findAll({
      where: {
        event_id: { [Op.in]: eventIds },
        status: REGISTRATION_STATUS.CONFIRMED,
      },
      include: [
        {
          model: events,
          as: 'event',
          attributes: ['id', 'name', 'slug'],
        },
        {
          model: ticket_categories,
          as: 'ticket_category',
          attributes: ['id', 'name'],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    recentRegistrations = recentRows.map((row) => {
      const data = row.toJSON();
      return {
        id: data.id,
        registration_code: data.registration_code,
        full_name: data.full_name,
        email: data.email,
        created_at: data.createdAt,
        event: data.event,
        ticket_category: data.ticket_category,
      };
    });
  }

  return {
    success: true,
    message: 'Dashboard summary retrieved successfully',
    data: {
      totalEvents,
      activeEvents,
      totalRegistrations,
      upcomingEvents: upcomingEvents.map(compactEventSummary),
      pastEvents: pastEvents.map(compactEventSummary),
      recentRegistrations,
    },
  };
}

module.exports = { getSummary };