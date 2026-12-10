const { Op } = require('sequelize');
const { sequelize, users, organizations, events, registrations } = require('../model/init-models');
const { ORG_STATUS, USER_STATUS, EVENT_STATUS, REGISTRATION_STATUS } = require('../common/constant');

function escapeIlike(term) {
  return term.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

async function listOrganizations(req) {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const offset = (page - 1) * limit;
  const where = {};

  if (req.query.status) where.status = req.query.status;
  if (req.query.q?.trim()) {
    where.name = { [Op.iLike]: `%${escapeIlike(req.query.q.trim())}%` };
  }

  const { rows, count } = await organizations.findAndCountAll({
    where,
    include: [
      {
        model: users,
        as: 'user',
        attributes: ['id', 'email', 'status', 'role_id'],
      },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  const data = rows.map((org) => {
    const item = org.toJSON();
    return {
      id: item.id,
      name: item.name,
      status: item.status,
      phone: item.phone,
      country_code: item.country_code,
      logo_url: item.logo_url,
      user_id: item.user_id,
      user: item.user,
      created_at: item.createdAt,
    };
  });

  return {
    success: true,
    message: 'Organizations retrieved successfully',
    data,
    pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) || 0 },
  };
}

async function updateOrganizationStatus(req) {
  const org = await organizations.findByPk(req.params.orgId, {
    include: [{ model: users, as: 'user' }],
  });

  if (!org) {
    const err = new Error('Organization not found');
    err.statusCode = 404;
    throw err;
  }

  const nextStatus = req.body.status;

  await sequelize.transaction(async (transaction) => {
    await org.update({ status: nextStatus }, { transaction });

    if (org.user) {
      const userStatus =
        nextStatus === ORG_STATUS.INACTIVE ? USER_STATUS.INACTIVE : USER_STATUS.ACTIVE;
      await org.user.update({ status: userStatus }, { transaction });
    }
  });

  await org.reload();

  return {
    success: true,
    message: 'Organization status updated successfully',
    data: {
      id: org.id,
      name: org.name,
      status: org.status,
    },
  };
}

async function listEvents(req) {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const offset = (page - 1) * limit;
  const where = {};

  if (req.query.status) where.status = req.query.status;
  if (req.query.q?.trim()) {
    where.name = { [Op.iLike]: `%${escapeIlike(req.query.q.trim())}%` };
  }

  const { rows, count } = await events.findAndCountAll({
    where,
    include: [
      {
        model: organizations,
        as: 'organization',
        attributes: ['id', 'name'],
      },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
    paranoid: true,
  });

  const data = rows.map((event) => {
    const item = event.toJSON();
    return {
      id: item.id,
      name: item.name,
      slug: item.slug,
      status: item.status,
      start_date: item.start_date,
      end_date: item.end_date,
      organization: item.organization,
      created_at: item.createdAt,
    };
  });

  return {
    success: true,
    message: 'Events retrieved successfully',
    data,
    pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) || 0 },
  };
}

async function takeDownEvent(req) {
  const event = await events.findByPk(req.params.eventId);
  if (!event) {
    const err = new Error('Event not found');
    err.statusCode = 404;
    throw err;
  }

  await event.update({ status: EVENT_STATUS.TAKEN_DOWN });
  await event.reload();

  return {
    success: true,
    message: 'Event taken down successfully',
    data: {
      id: event.id,
      name: event.name,
      slug: event.slug,
      status: event.status,
    },
  };
}

async function getPlatformStats() {
  const [totalOrganizations, totalEvents, totalRegistrations] = await Promise.all([
    organizations.count(),
    events.count(),
    registrations.count({ where: { status: REGISTRATION_STATUS.CONFIRMED } }),
  ]);

  return {
    success: true,
    message: 'Platform stats retrieved successfully',
    data: {
      totalOrganizations,
      totalEvents,
      totalRegistrations,
    },
  };
}

module.exports = {
  listOrganizations,
  updateOrganizationStatus,
  listEvents,
  takeDownEvent,
  getPlatformStats,
};