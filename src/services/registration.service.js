const {
  events,
  form_fields,
  ticket_categories,
  registrations,
  sequelize,
} = require('../model/init-models');
const { EVENT_STATUS, REGISTRATION_STATUS } = require('../common/constant');
const { validateAnswers } = require('../utils/dynamicValidator');
const { phoneCountryCodeFieldKey } = require('../model/dto/phone.dto');
const { generateUniqueRegistrationCode } = require('../utils/registrationCode');
const { getRegistrationState, computeTotalSeatsLeft } = require('../utils/registrationState');
const { loadCategoriesWithSeats } = require('./ticketCategory.service');
const { sendRegistrationConfirmationEmailSafely } = require('./mail.service');
const { provisionCloudinaryTickets } = require('./registrationTicket.service');

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function extractPhoneFromAnswers(formFields, normalized) {
  const phoneField = formFields.find((f) => f.type === 'phone');
  if (!phoneField) {
    return { phone: null, country_code: null };
  }
  const key = phoneField.field_key;
  return {
    phone: normalized[key] ?? null,
    country_code: normalized[phoneCountryCodeFieldKey(key)] ?? null,
  };
}

function registrationNotOpenMessage(state) {
  switch (state) {
    case 'cancelled':
      return 'This event has been cancelled';
    case 'closed_manual':
      return 'Registrations are closed';
    case 'closed_date':
      return 'The registration window has ended';
    case 'not_started':
      return 'Registration has not opened yet';
    case 'sold_out':
      return 'This event is sold out';
    default:
      return 'Registrations are not open';
  }
}

async function registerForPublicEvent(slug, { ticket_category_id: ticketCategoryId, answers }) {
  const eventRow = await events.findOne({ where: { slug } });
  if (!eventRow || eventRow.status !== EVENT_STATUS.PUBLISHED) {
    throw httpError(404, 'Event not found');
  }

  const fields = await form_fields.findAll({ where: { event_id: eventRow.id } });
  const validation = validateAnswers(fields, answers);
  if (!validation.ok) {
    const err = httpError(422, 'Validation failed');
    err.errors = validation.errors;
    throw err;
  }

  const normalizedAnswers = validation.normalized;
  const email = normalizedAnswers.email;
  const fullName = normalizedAnswers.full_name;
  const { phone, country_code: countryCode } = extractPhoneFromAnswers(fields, normalizedAnswers);

  if (!email || !fullName) {
    throw httpError(422, 'Validation failed');
  }

  const categories = await loadCategoriesWithSeats(eventRow.id);
  const eventConfirmedPreview = await registrations.count({
    where: { event_id: eventRow.id, status: REGISTRATION_STATUS.CONFIRMED },
  });
  const seatsLeft = computeTotalSeatsLeft(eventRow, categories, eventConfirmedPreview);
  const state = getRegistrationState(eventRow, { totalSeatsLeft: seatsLeft });
  if (state !== 'open') {
    throw httpError(409, registrationNotOpenMessage(state));
  }

  const registration = await sequelize.transaction(async (transaction) => {
    const ev = await events.findByPk(eventRow.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!ev || ev.status !== EVENT_STATUS.PUBLISHED) {
      throw httpError(404, 'Event not found');
    }

    const cat = await ticket_categories.findOne({
      where: {
        id: ticketCategoryId,
        event_id: ev.id,
        is_active: true,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!cat) {
      throw httpError(400, 'Invalid ticket category');
    }

    const catCount = await registrations.count({
      where: {
        ticket_category_id: cat.id,
        status: REGISTRATION_STATUS.CONFIRMED,
      },
      transaction,
    });

    if (catCount >= cat.quantity) {
      throw httpError(409, 'This ticket category is sold out');
    }

    if (ev.max_registrations) {
      const total = await registrations.count({
        where: { event_id: ev.id, status: REGISTRATION_STATUS.CONFIRMED },
        transaction,
      });
      if (total >= ev.max_registrations) {
        throw httpError(409, 'Event is full');
      }
    }

    const dup = await registrations.findOne({
      where: { event_id: ev.id, email },
      transaction,
    });
    if (dup) {
      throw httpError(409, 'This email is already registered for this event');
    }

    const code = await generateUniqueRegistrationCode(registrations, transaction);

    return registrations.create(
      {
        registration_code: code,
        event_id: ev.id,
        ticket_category_id: cat.id,
        full_name: fullName,
        email,
        country_code: countryCode,
        phone,
        answers: normalizedAnswers,
        status: REGISTRATION_STATUS.CONFIRMED,
      },
      { transaction }
    );
  });

  const category = await ticket_categories.findByPk(registration.ticket_category_id);

  let ticketUrls = {
    ticket_png_url: registration.ticket_png_url ?? null,
    ticket_pdf_url: registration.ticket_pdf_url ?? null,
  };
  try {
    const uploaded = await provisionCloudinaryTickets(registration.registration_code);
    if (uploaded) {
      ticketUrls = uploaded;
      await registration.reload();
    }
  } catch (ticketErr) {
    console.error('[ticket] Cloudinary ticket upload failed', ticketErr);
  }

  sendRegistrationConfirmationEmailSafely({
    to: email,
    fullName,
    eventName: eventRow.name,
    registrationCode: registration.registration_code,
    categoryName: category?.name || 'Ticket',
    eventDate: eventRow.start_date,
    venue: eventRow.venue,
    onlineLink: eventRow.online_link,
  })
    .then(async (result) => {
      if (result?.sent) {
        await registration.update({ email_sent_at: new Date() });
      }
    })
    .catch((mailErr) => {
      console.error('[mail] registration confirmation failed', mailErr);
    });

  return {
    success: true,
    message: 'Registration successful',
    data: {
      registration_code: registration.registration_code,
      full_name: registration.full_name,
      email: registration.email,
      country_code: registration.country_code,
      phone: registration.phone,
      event: {
        name: eventRow.name,
        slug: eventRow.slug,
        start_date: eventRow.start_date,
        venue: eventRow.venue,
        online_link: eventRow.online_link,
      },
      ticket_category: {
        id: category?.id,
        name: category?.name,
      },
      ticket_png_url: ticketUrls.ticket_png_url,
      ticket_pdf_url: ticketUrls.ticket_pdf_url,
    },
  };
}

async function getRegistrationConfirmation(code) {
  const row = await registrations.findOne({
    where: { registration_code: code },
    include: [
      {
        model: events,
        as: 'event',
        attributes: [
          'name',
          'slug',
          'start_date',
          'end_date',
          'start_time',
          'end_time',
          'venue',
          'online_link',
          'status',
        ],
      },
      {
        model: ticket_categories,
        as: 'ticket_category',
        attributes: ['id', 'name'],
      },
    ],
  });

  if (!row) {
    throw httpError(404, 'Registration not found');
  }

  const data = row.toJSON();

  return {
    success: true,
    message: 'Registration retrieved successfully',
    data: {
      registration_code: data.registration_code,
      full_name: data.full_name,
      email: data.email,
      country_code: data.country_code,
      phone: data.phone,
      status: data.status,
      created_at: data.createdAt,
      event: data.event,
      ticket_category: data.ticket_category,
      ticket_png_url: data.ticket_png_url ?? null,
      ticket_pdf_url: data.ticket_pdf_url ?? null,
    },
  };
}

module.exports = {
  registerForPublicEvent,
  getRegistrationConfirmation,
};