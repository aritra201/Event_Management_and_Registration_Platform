const { Op } = require('sequelize');
const {
  registrations,
  ticket_categories,
  form_fields,
} = require('../model/init-models');
const { REGISTRATION_STATUS } = require('../common/constant');
const { rowsToCsv } = require('../utils/csv');

function escapeIlike(term) {
  return term.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

function parseSort(sort) {
  switch (sort) {
    case 'created_at':
    case 'created_at:asc':
      return [['createdAt', 'ASC']];
    case '-created_at':
    case 'created_at:desc':
      return [['createdAt', 'DESC']];
    case 'full_name':
      return [['full_name', 'ASC']];
    case '-full_name':
      return [['full_name', 'DESC']];
    default:
      return [['createdAt', 'DESC']];
  }
}

function buildListWhere(eventId, query) {
  const where = { event_id: eventId };

  if (query.status) {
    where.status = query.status;
  }

  if (query.ticket_category_id) {
    where.ticket_category_id = query.ticket_category_id;
  }

  if (query.from || query.to) {
    where.createdAt = {};
    if (query.from) {
      where.createdAt[Op.gte] = query.from;
    }
    if (query.to) {
      const end = new Date(query.to);
      end.setHours(23, 59, 59, 999);
      where.createdAt[Op.lte] = end;
    }
  }

  if (query.q?.trim()) {
    const pattern = `%${escapeIlike(query.q.trim())}%`;
    where[Op.or] = [
      { full_name: { [Op.iLike]: pattern } },
      { email: { [Op.iLike]: pattern } },
      { phone: { [Op.iLike]: pattern } },
    ];
  }

  return where;
}

function serializeRegistrationListItem(row) {
  const data = row.toJSON();
  return {
    id: data.id,
    registration_code: data.registration_code,
    full_name: data.full_name,
    email: data.email,
    country_code: data.country_code,
    phone: data.phone,
    status: data.status,
    ticket_category: data.ticket_category
      ? { id: data.ticket_category.id, name: data.ticket_category.name }
      : null,
    created_at: data.createdAt,
  };
}

function serializeRegistrationDetail(row) {
  const data = row.toJSON();
  return {
    id: data.id,
    registration_code: data.registration_code,
    full_name: data.full_name,
    email: data.email,
    country_code: data.country_code,
    phone: data.phone,
    status: data.status,
    answers: data.answers,
    ticket_category: data.ticket_category
      ? { id: data.ticket_category.id, name: data.ticket_category.name }
      : null,
    email_sent_at: data.email_sent_at,
    created_at: data.createdAt,
    updated_at: data.updatedAt,
  };
}

async function findRegistrationForEvent(eventId, registrationId) {
  const row = await registrations.findOne({
    where: { id: registrationId, event_id: eventId },
    include: [
      {
        model: ticket_categories,
        as: 'ticket_category',
        attributes: ['id', 'name'],
      },
    ],
  });
  if (!row) {
    const err = new Error('Registration not found');
    err.statusCode = 404;
    throw err;
  }
  return row;
}

async function listRegistrations(req) {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const offset = (page - 1) * limit;
  const where = buildListWhere(req.event.id, req.query);

  const { rows, count } = await registrations.findAndCountAll({
    where,
    include: [
      {
        model: ticket_categories,
        as: 'ticket_category',
        attributes: ['id', 'name'],
      },
    ],
    order: parseSort(req.query.sort),
    limit,
    offset,
  });

  return {
    success: true,
    message: 'Registrations retrieved successfully',
    data: rows.map(serializeRegistrationListItem),
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 0,
    },
  };
}

async function getRegistrationById(req) {
  const row = await findRegistrationForEvent(req.event.id, req.params.registrationId);
  return {
    success: true,
    message: 'Registration retrieved successfully',
    data: serializeRegistrationDetail(row),
  };
}

async function cancelRegistration(req) {
  const row = await findRegistrationForEvent(req.event.id, req.params.registrationId);

  if (row.status === REGISTRATION_STATUS.CANCELLED) {
    const err = new Error('Registration is already cancelled');
    err.statusCode = 400;
    throw err;
  }

  await row.update({ status: REGISTRATION_STATUS.CANCELLED });
  await row.reload();

  return {
    success: true,
    message: 'Registration cancelled successfully',
    data: serializeRegistrationDetail(row),
  };
}

async function exportRegistrationsCsv(req) {
  const where = buildListWhere(req.event.id, req.query);
  const fields = await form_fields.findAll({
    where: { event_id: req.event.id },
    order: [
      ['position', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  const rows = await registrations.findAll({
    where,
    include: [
      {
        model: ticket_categories,
        as: 'ticket_category',
        attributes: ['name'],
      },
    ],
    order: parseSort(req.query.sort),
  });

  const columns = [
    { key: 'registration_code', label: 'Registration ID' },
    { key: 'full_name', label: 'Full Name' },
    { key: 'email', label: 'Email' },
    { key: 'country_code', label: 'Country Code' },
    { key: 'phone', label: 'Phone' },
    { key: 'ticket_category', label: 'Ticket Category' },
    { key: 'status', label: 'Status' },
    { key: 'created_at', label: 'Registered At' },
    ...fields.map((f) => ({ key: f.field_key, label: f.label })),
  ];

  const dataRows = rows.map((row) => {
    const item = row.toJSON();
    const flat = {
      registration_code: item.registration_code,
      full_name: item.full_name,
      email: item.email,
      country_code: item.country_code,
      phone: item.phone,
      ticket_category: item.ticket_category?.name || '',
      status: item.status,
      created_at: item.createdAt,
    };
    for (const field of fields) {
      flat[field.field_key] = item.answers?.[field.field_key];
    }
    return flat;
  });

  const csv = rowsToCsv(columns, dataRows);
  const filename = `${req.event.slug}-participants.csv`;

  return {
    csv,
    filename,
  };
}

module.exports = {
  listRegistrations,
  getRegistrationById,
  cancelRegistration,
  exportRegistrationsCsv,
  buildListWhere,
};