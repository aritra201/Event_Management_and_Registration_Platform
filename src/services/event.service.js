const { Op } = require('sequelize');
const {
  events,
  landing_pages,
  form_fields,
  ticket_categories,
  sequelize,
} = require('../model/init-models');
const { EVENT_STATUS, EVENT_MODE } = require('../common/constant');
const { generateUniqueSlug } = require('../utils/slug');

const DEFAULT_SYSTEM_FIELDS = [
  {
    label: 'Full Name',
    field_key: 'full_name',
    type: 'text',
    is_required: true,
    position: 0,
    is_system: true,
    placeholder: 'Your full name',
  },
  {
    label: 'Email',
    field_key: 'email',
    type: 'email',
    is_required: true,
    position: 1,
    is_system: true,
    placeholder: 'you@example.com',
  },
];

function escapeIlike(term) {
  return term.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

function serializeEvent(event) {
  const data = event.toJSON();
  return {
    id: data.id,
    organization_id: data.organization_id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    category: data.category,
    mode: data.mode,
    venue: data.venue,
    online_link: data.online_link,
    start_date: data.start_date,
    end_date: data.end_date,
    start_time: data.start_time,
    end_time: data.end_time,
    organizer_name: data.organizer_name,
    contact_email: data.contact_email,
    contact_phone: data.contact_phone,
    banner_url: data.banner_url,
    logo_url: data.logo_url,
    status: data.status,
    registration_start_at: data.registration_start_at,
    registration_end_at: data.registration_end_at,
    max_registrations: data.max_registrations,
    registrations_closed: data.registrations_closed,
    published_at: data.published_at,
    created_at: data.createdAt,
    updated_at: data.updatedAt,
  };
}

async function seedEventChildren(event, transaction) {
  await landing_pages.create(
    {
      event_id: event.id,
      template: 'classic',
      heading: event.name,
      cta_text: 'Register Now',
    },
    { transaction }
  );

  await form_fields.bulkCreate(
    DEFAULT_SYSTEM_FIELDS.map((field) => ({ ...field, event_id: event.id })),
    { transaction }
  );
}

function validateEventDatesAndTimes(payload) {
  const { start_date: startDate, end_date: endDate, start_time: startTime, end_time: endTime } =
    payload;

  if (startDate && endDate && endDate < startDate) {
    const err = new Error('end_date must be on or after start_date');
    err.statusCode = 400;
    throw err;
  }

  if (startDate && endDate && startDate === endDate && startTime && endTime && endTime <= startTime) {
    const err = new Error('end_time must be after start_time');
    err.statusCode = 400;
    throw err;
  }

  const regStart = payload.registration_start_at;
  const regEnd = payload.registration_end_at;
  if (regStart && regEnd && regEnd < regStart) {
    const err = new Error('registration_end_at must be on or after registration_start_at');
    err.statusCode = 400;
    throw err;
  }
}

async function createEvent(req) {
  const { name, description, category, mode } = req.body;
  const slug = await generateUniqueSlug(name, events);

  const result = await sequelize.transaction(async (transaction) => {
    const event = await events.create(
      {
        organization_id: req.org.id,
        name: name.trim(),
        slug,
        description: description?.trim() || null,
        category: category?.trim() || null,
        mode: mode || null,
        status: EVENT_STATUS.DRAFT,
      },
      { transaction }
    );

    await seedEventChildren(event, transaction);
    return event;
  });

  return {
    success: true,
    message: 'Event created successfully',
    data: {
      ...serializeEvent(result),
      landing_page_created: true,
      default_form_fields: DEFAULT_SYSTEM_FIELDS.map((f) => f.field_key),
    },
  };
}

const UPDATABLE_EVENT_FIELDS = [
  'description',
  'category',
  'mode',
  'venue',
  'online_link',
  'start_date',
  'end_date',
  'start_time',
  'end_time',
  'organizer_name',
  'contact_email',
  'contact_phone',
  'banner_url',
  'logo_url',
  'registration_start_at',
  'registration_end_at',
  'max_registrations',
];

async function updateEvent(req) {
  const event = req.event;
  const body = req.body;

  const updates = {};
  for (const key of UPDATABLE_EVENT_FIELDS) {
    if (body[key] !== undefined) {
      updates[key] = body[key];
    }
  }

  if (body.name !== undefined) {
    updates.name = body.name.trim();
    if (event.status === EVENT_STATUS.DRAFT) {
      updates.slug = await generateUniqueSlug(updates.name, events);
    }
  }

  if (Object.keys(updates).length === 0) {
    const err = new Error('At least one field is required to update');
    err.statusCode = 400;
    throw err;
  }

  const merged = { ...event.toJSON(), ...updates };
  validateEventDatesAndTimes(merged);

  const mode = merged.mode;
  if (
    (mode === EVENT_MODE.OFFLINE || mode === EVENT_MODE.HYBRID) &&
    !merged.venue?.trim()
  ) {
    const err = new Error('venue is required when mode is offline or hybrid');
    err.statusCode = 400;
    throw err;
  }

  if (updates.end_date === undefined && updates.start_date && !event.end_date) {
    updates.end_date = updates.start_date;
  }

  await event.update(updates);
  await event.reload();

  if (updates.name) {
    await landing_pages.update(
      { heading: event.name },
      { where: { event_id: event.id } }
    );
  }

  return {
    success: true,
    message: 'Event updated successfully',
    data: serializeEvent(event),
  };
}

async function listEvents(req) {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const offset = (page - 1) * limit;

  const where = { organization_id: req.org.id };

  if (req.query.status) {
    where.status = req.query.status;
  }

  if (req.query.q) {
    where.name = { [Op.iLike]: `%${escapeIlike(req.query.q.trim())}%` };
  }

  const today = new Date().toISOString().slice(0, 10);
  if (req.query.when === 'upcoming') {
    where.start_date = { [Op.gte]: today };
  } else if (req.query.when === 'past') {
    where.end_date = { [Op.lt]: today };
  }

  const { rows, count } = await events.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return {
    success: true,
    message: 'Events retrieved successfully',
    data: rows.map(serializeEvent),
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 0,
    },
  };
}

async function getEventById(req) {
  const formFieldCount = await form_fields.count({ where: { event_id: req.event.id } });
  const landingPage = await landing_pages.findOne({ where: { event_id: req.event.id } });

  return {
    success: true,
    message: 'Event retrieved successfully',
    data: {
      ...serializeEvent(req.event),
      landing_page_id: landingPage?.id ?? null,
      form_field_count: formFieldCount,
    },
  };
}

async function deleteEvent(req) {
  await req.event.destroy();
  return {
    success: true,
    message: 'Event deleted successfully',
    data: { id: req.event.id },
  };
}

module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
  listEvents,
  getEventById,
  serializeEvent,
};