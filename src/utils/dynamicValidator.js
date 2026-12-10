const { CHOICE_FIELD_TYPES } = require('../common/constant');
const {
  normalizeCountryCode,
  phoneCountryCodeFieldKey,
  isValidLocalPhone,
  isValidCountryCode,
  phoneFieldUsesCountryCode,
} = require('../model/dto/phone.dto');

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/g;

function sanitizeString(value) {
  if (typeof value !== 'string') return value;
  return value.replace(CONTROL_CHAR_REGEX, '').trim();
}

function isEmptyValue(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function buildAllowedAnswerKeys(formFields) {
  const keys = new Set();
  for (const field of formFields) {
    keys.add(field.field_key);
    if (field.type === 'phone' && phoneFieldUsesCountryCode(field)) {
      keys.add(phoneCountryCodeFieldKey(field.field_key));
    }
  }
  return keys;
}

function validatePhoneField(field, answers, errors, normalized) {
  const key = field.field_key;
  const countryKey = phoneCountryCodeFieldKey(key);
  const usesCc = phoneFieldUsesCountryCode(field);

  let phoneValue = answers[key];
  let countryValue = usesCc ? answers[countryKey] : undefined;

  if (typeof phoneValue === 'string') phoneValue = sanitizeString(phoneValue);
  if (typeof countryValue === 'string') countryValue = sanitizeString(countryValue);

  const phoneEmpty = isEmptyValue(phoneValue);
  const countryEmpty = isEmptyValue(countryValue);

  if (phoneEmpty && countryEmpty) {
    if (field.is_required) {
      errors[key] = 'This field is required';
      if (usesCc) errors[countryKey] = 'Country code is required';
    } else {
      normalized[key] = null;
      if (usesCc) normalized[countryKey] = null;
    }
    return;
  }

  if (usesCc) {
    if (phoneEmpty) {
      errors[key] = 'Phone number is required when country code is provided';
      return;
    }
    if (countryEmpty) {
      errors[countryKey] = 'Country code is required (e.g. +91)';
      return;
    }
    const cc = normalizeCountryCode(countryValue);
    if (!isValidCountryCode(cc)) {
      errors[countryKey] = 'Country code must be like +91, +1, +44';
      return;
    }
    normalized[countryKey] = cc;
  }

  if (typeof phoneValue !== 'string' || !isValidLocalPhone(phoneValue)) {
    errors[key] = 'Phone must be 7–15 digits (no country code in this field)';
    return;
  }

  normalized[key] = phoneValue;
}

function validateAnswers(formFields, rawAnswers) {
  const answers = rawAnswers && typeof rawAnswers === 'object' ? { ...rawAnswers } : {};
  const errors = {};
  const normalized = {};

  const allowedKeys = buildAllowedAnswerKeys(formFields);

  for (const key of Object.keys(answers)) {
    if (!allowedKeys.has(key)) {
      errors[key] = 'Unknown field';
    }
  }

  for (const field of formFields) {
    if (field.type === 'phone') {
      validatePhoneField(field, answers, errors, normalized);
      continue;
    }

    const key = field.field_key;
    let value = answers[key];

    if (typeof value === 'string') {
      value = sanitizeString(value);
    } else if (Array.isArray(value)) {
      value = value.map((v) => (typeof v === 'string' ? sanitizeString(v) : v));
    }

    if (isEmptyValue(value)) {
      if (field.is_required) {
        errors[key] = 'This field is required';
      } else {
        normalized[key] = Array.isArray(value) ? [] : value ?? null;
      }
      continue;
    }

    const validation = field.validation || {};
    const maxLenDefault = field.type === 'textarea' ? 2000 : 1000;

    switch (field.type) {
      case 'text':
      case 'textarea': {
        if (typeof value !== 'string') {
          errors[key] = 'Must be text';
          break;
        }
        const minL = validation.minLength ?? 0;
        const maxL = validation.maxLength ?? maxLenDefault;
        if (value.length < minL) errors[key] = `Minimum length is ${minL}`;
        else if (value.length > maxL) errors[key] = `Maximum length is ${maxL}`;
        else normalized[key] = value;
        break;
      }
      case 'email': {
        if (typeof value !== 'string' || !validateEmail(value)) {
          errors[key] = 'Invalid email address';
        } else normalized[key] = value.toLowerCase();
        break;
      }
      case 'number': {
        const num = Number(value);
        if (!Number.isFinite(num)) {
          errors[key] = 'Must be a number';
          break;
        }
        if (validation.min !== undefined && num < validation.min) {
          errors[key] = `Minimum value is ${validation.min}`;
        } else if (validation.max !== undefined && num > validation.max) {
          errors[key] = `Maximum value is ${validation.max}`;
        } else normalized[key] = num;
        break;
      }
      case 'date': {
        if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
          errors[key] = 'Invalid date';
        } else normalized[key] = value;
        break;
      }
      case 'dropdown':
      case 'radio': {
        if (typeof value !== 'string') {
          errors[key] = 'Invalid selection';
          break;
        }
        if (!field.options?.includes(value)) {
          errors[key] = 'Invalid option';
        } else normalized[key] = value;
        break;
      }
      case 'checkbox': {
        if (!Array.isArray(value)) {
          errors[key] = 'Must be an array of options';
          break;
        }
        const invalid = value.find((v) => !field.options?.includes(v));
        if (invalid !== undefined) errors[key] = 'Invalid option in selection';
        else normalized[key] = value;
        break;
      }
      case 'file':
        if (typeof value !== 'string') {
          errors[key] = 'Invalid file value';
        } else normalized[key] = value;
        break;
      default:
        if (CHOICE_FIELD_TYPES.includes(field.type)) {
          errors[key] = 'Invalid field configuration';
        } else {
          normalized[key] = value;
        }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, normalized: null };
  }

  return { ok: true, errors: null, normalized };
}

module.exports = { validateAnswers, sanitizeString, buildAllowedAnswerKeys };