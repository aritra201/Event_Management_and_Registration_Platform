const { events, form_fields, registrations } = require('../model/init-models');
const { EVENT_STATUS, REGISTRATION_STATUS } = require('../common/constant');
const {
  getLandingPageForEvent,
  serializeLandingPage,
} = require('./landingPage.service');
const { loadCategoriesWithSeats } = require('./ticketCategory.service');
const { serializeEvent } = require('./event.service');
const { getRegistrationState, computeTotalSeatsLeft } = require('../utils/registrationState');
const {
  phoneCountryCodeFieldKey,
  phoneFieldUsesCountryCode,
} = require('../model/dto/phone.dto');

const PUBLIC_VIEW_STATUSES = new Set([
  EVENT_STATUS.PUBLISHED,
  EVENT_STATUS.CLOSED,
  EVENT_STATUS.CANCELLED,
]);

function serializePublicField(field) {
  const data = field.toJSON ? field.toJSON() : field;
  const payload = {
    id: data.id,
    label: data.label,
    field_key: data.field_key,
    type: data.type,
    placeholder: data.placeholder,
    is_required: data.is_required,
    options: data.options,
    validation: data.validation,
    position: data.position,
  };

  if (data.type === 'phone' && phoneFieldUsesCountryCode(data)) {
    payload.country_code_field_key = phoneCountryCodeFieldKey(data.field_key);
  }

  return payload;
}

function serializePublicEvent(event) {
  const base = serializeEvent(event);
  return {
    name: base.name,
    slug: base.slug,
    description: base.description,
    category: base.category,
    mode: base.mode,
    venue: base.venue,
    online_link: base.online_link,
    start_date: base.start_date,
    end_date: base.end_date,
    start_time: base.start_time,
    end_time: base.end_time,
    organizer_name: base.organizer_name,
    contact_email: base.contact_email,
    contact_phone: base.contact_phone,
    banner_url: base.banner_url,
    logo_url: base.logo_url,
    status: base.status,
    registration_start_at: base.registration_start_at,
    registration_end_at: base.registration_end_at,
  };
}

async function countConfirmedForEvent(eventId) {
  return registrations.count({
    where: { event_id: eventId, status: REGISTRATION_STATUS.CONFIRMED },
  });
}

async function buildEventPagePayload(eventRow, { allowUnpublished = false } = {}) {
  if (!allowUnpublished && !PUBLIC_VIEW_STATUSES.has(eventRow.status)) {
    const err = new Error('Event not found');
    err.statusCode = 404;
    throw err;
  }

  const { page, sections } = await getLandingPageForEvent(eventRow.id);
  const landing = serializeLandingPage(page, sections);
  const visibleSections = landing.sections.filter((s) => s.is_visible !== false);

  const fields = await form_fields.findAll({
    where: { event_id: eventRow.id },
    order: [
      ['position', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  const categories = await loadCategoriesWithSeats(eventRow.id);
  const publicCategories = categories
    .filter((c) => c.is_active)
    .map(({ registered, ...rest }) => rest);

  const eventConfirmed = await countConfirmedForEvent(eventRow.id);
  const seatsLeft = computeTotalSeatsLeft(eventRow, categories, eventConfirmed);
  const registrationState = getRegistrationState(eventRow, { totalSeatsLeft: seatsLeft });

  return {
    event: serializePublicEvent(eventRow),
    landing_page: {
      ...landing,
      sections: visibleSections,
    },
    form_fields: fields.map(serializePublicField),
    ticket_categories: publicCategories,
    registration_state: registrationState,
    seats_remaining: seatsLeft,
  };
}

async function getEventBySlug(slug) {
  const eventRow = await events.findOne({ where: { slug } });
  if (!eventRow) {
    const err = new Error('Event not found');
    err.statusCode = 404;
    throw err;
  }

  const data = await buildEventPagePayload(eventRow);
  return {
    success: true,
    message: 'Event retrieved successfully',
    data,
  };
}

async function getPreviewForOwner(req) {
  const data = await buildEventPagePayload(req.event, { allowUnpublished: true });
  return {
    success: true,
    message: 'Event preview retrieved successfully',
    data,
  };
}

module.exports = {
  buildEventPagePayload,
  getEventBySlug,
  getPreviewForOwner,
};