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

const FIELD_TYPE = [
  'text',
  'textarea',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
  'file',
];

const CHOICE_FIELD_TYPES = ['dropdown', 'radio', 'checkbox'];

const FORM_FIELD_PRESETS = [
  {
    label: 'Phone',
    field_key: 'phone',
    type: 'phone',
    placeholder: '10-digit mobile number',
    validation: { with_country_code: true },
  },
  { label: 'College', field_key: 'college', type: 'text', placeholder: 'College / university name' },
  { label: 'Course / Branch', field_key: 'course_branch', type: 'text' },
  { label: 'Year of study', field_key: 'year_of_study', type: 'dropdown', options: ['1st', '2nd', '3rd', '4th', 'Other'] },
  { label: 'Company', field_key: 'company', type: 'text' },
  { label: 'Designation', field_key: 'designation', type: 'text' },
  { label: 'Age', field_key: 'age', type: 'number', validation: { min: 16, max: 99 } },
  {
    label: 'Gender',
    field_key: 'gender',
    type: 'radio',
    options: ['Male', 'Female', 'Other', 'Prefer not to say'],
  },
  { label: 'Address', field_key: 'address', type: 'textarea' },
];

const REGISTRATION_STATUS = { CONFIRMED: 'confirmed', CANCELLED: 'cancelled' };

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
  FIELD_TYPE,
  CHOICE_FIELD_TYPES,
  FORM_FIELD_PRESETS,
  REGISTRATION_STATUS,
  OTP_PURPOSE,
  REGISTRATION_OTP_EXPIRY_MINUTES,
  REGISTRATION_OTP_MAX_ATTEMPTS,
  PASSWORD_RESET_TOKEN_EXPIRY_HOURS,
};