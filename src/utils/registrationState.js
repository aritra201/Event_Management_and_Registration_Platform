const { EVENT_STATUS } = require('../common/constant');

function startOfDay(dateValue) {
  const d = new Date(dateValue);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(dateValue) {
  const d = new Date(dateValue);
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * @param {object} event - event row (Sequelize or plain)
 * @param {object} opts
 * @param {number} opts.totalSeatsLeft - min(category caps, event cap)
 * @param {Date} [opts.now]
 */
function getRegistrationState(event, { totalSeatsLeft, now = new Date() }) {
  if (event.status === EVENT_STATUS.CANCELLED) return 'cancelled';
  if (event.registrations_closed) return 'closed_manual';
  if (event.registration_start_at && now < startOfDay(event.registration_start_at)) {
    return 'not_started';
  }
  if (event.registration_end_at && now > endOfDay(event.registration_end_at)) {
    return 'closed_date';
  }
  if (totalSeatsLeft <= 0) return 'sold_out';
  return 'open';
}

function computeTotalSeatsLeft(event, categories, eventConfirmedCount) {
  const activeRemaining = categories
    .filter((c) => c.is_active)
    .reduce((sum, c) => sum + Math.max(0, c.remaining), 0);

  if (!event.max_registrations) {
    return activeRemaining;
  }

  const eventRemaining = event.max_registrations - eventConfirmedCount;
  return Math.max(0, Math.min(activeRemaining, eventRemaining));
}

module.exports = {
  getRegistrationState,
  computeTotalSeatsLeft,
  startOfDay,
  endOfDay,
};