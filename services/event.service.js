const { events } = require('../model/init-models');
const { EVENT_STATUS } = require('../common/constant');
const { generateUniqueSlug } = require('../utils/slug');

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

async function createEvent(req) {
  const { name, description, category, mode } = req.body;
  const slug = await generateUniqueSlug(name, events);

  const event = await events.create({
    organization_id: req.org.id,
    name: name.trim(),
    slug,
    description: description?.trim() || null,
    category: category?.trim() || null,
    mode: mode || null,
    status: EVENT_STATUS.DRAFT,
  });

  return {
    success: true,
    message: 'Event created successfully',
    data: serializeEvent(event),
  };
}

module.exports = { createEvent, serializeEvent };