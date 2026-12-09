const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  NOT_VERIFIED: 'not-verified',
}

// users.role_id
const ROLE = { ORG: 1, ADMIN: 2 };

const ORG_STATUS = { ACTIVE: 'active', INACTIVE: 'inactive' };

const EVENT_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  UNPUBLISHED: 'unpublished',
  CLOSED: 'closed',
  CANCELLED: 'cancelled',
  TAKEN_DOWN: 'taken_down',
};

const EVENT_MODE = { ONLINE: 'online', OFFLINE: 'offline', HYBRID: 'hybrid' };

const SECTION_TYPE = [
  'about',
  'schedule',
  'speakers',
  'sponsors',
  'venue',
  'faqs',
  'contact',
  'custom',
];

const LANDING_TEMPLATES = ['classic', 'modern'];

const OTP_PURPOSE = {
  REGISTRATION: 'registration',
  PASSWORD_RESET: 'password_reset',
};

const REGISTRATION_OTP_EXPIRY_MINUTES = 10;
const REGISTRATION_OTP_MAX_ATTEMPTS = 5;
const PASSWORD_RESET_TOKEN_EXPIRY_HOURS = 1;

module.exports = {
  USER_STATUS,
  ROLE,
  ORG_STATUS,
  EVENT_STATUS,
  EVENT_MODE,
  SECTION_TYPE,
  LANDING_TEMPLATES,
  OTP_PURPOSE,
  REGISTRATION_OTP_EXPIRY_MINUTES,
  REGISTRATION_OTP_MAX_ATTEMPTS,
  PASSWORD_RESET_TOKEN_EXPIRY_HOURS,
};