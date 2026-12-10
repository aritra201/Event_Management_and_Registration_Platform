const { Op } = require('sequelize');
const { form_fields, sequelize } = require('../model/init-models');
const { FORM_FIELD_PRESETS } = require('../common/constant');
const { generateUniqueFieldKey } = require('../utils/fieldKey');
const { validateChoiceFieldRules } = require('../model/dto/formField.dto');
const {
  phoneCountryCodeFieldKey,
  phoneFieldUsesCountryCode,
} = require('../model/dto/phone.dto');

function serializeField(field) {
  const data = field.toJSON();
  const payload = {
    id: data.id,
    event_id: data.event_id,
    label: data.label,
    field_key: data.field_key,
    type: data.type,
    placeholder: data.placeholder,
    is_required: data.is_required,
    options: data.options,
    validation: data.validation,
    position: data.position,
    is_system: data.is_system,
    created_at: data.createdAt,
    updated_at: data.updatedAt,
  };

  if (data.type === 'phone' && phoneFieldUsesCountryCode(data)) {
    payload.country_code_field_key = phoneCountryCodeFieldKey(data.field_key);
  }

  return payload;
}

async function listFields(req) {
  const rows = await form_fields.findAll({
    where: { event_id: req.event.id },
    order: [
      ['position', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  return {
    success: true,
    message: 'Form fields retrieved successfully',
    data: rows.map(serializeField),
  };
}

async function getPresets() {
  return {
    success: true,
    message: 'Form field presets retrieved successfully',
    data: FORM_FIELD_PRESETS,
  };
}

async function findFieldForEvent(eventId, fieldId) {
  const field = await form_fields.findOne({
    where: { id: fieldId, event_id: eventId },
  });
  if (!field) {
    const err = new Error('Form field not found');
    err.statusCode = 404;
    throw err;
  }
  return field;
}

async function createField(req) {
  const {
    label,
    type,
    placeholder,
    is_required: isRequired,
    options,
    validation,
    field_key: fieldKeyInput,
  } = req.body;

  validateChoiceFieldRules(type, options);

  const fieldKey =
    fieldKeyInput?.trim() ||
    (await generateUniqueFieldKey(label, req.event.id, form_fields));

  if (fieldKeyInput) {
    const dup = await form_fields.findOne({
      where: { event_id: req.event.id, field_key: fieldKey },
    });
    if (dup) {
      const err = new Error('field_key already exists for this event');
      err.statusCode = 409;
      throw err;
    }
  }

  const maxPos = await form_fields.max('position', {
    where: { event_id: req.event.id },
  });
  const position = Number.isFinite(maxPos) ? maxPos + 1 : 0;

  const field = await form_fields.create({
    event_id: req.event.id,
    label: label.trim(),
    field_key: fieldKey,
    type,
    placeholder: placeholder?.trim() || null,
    is_required: Boolean(isRequired),
    options: options || null,
    validation: validation || null,
    position,
    is_system: false,
  });

  return {
    success: true,
    message: 'Form field created successfully',
    data: serializeField(field),
  };
}

async function updateField(req) {
  const field = await findFieldForEvent(req.event.id, req.params.fieldId);
  const body = req.body;

  const nextType = body.type !== undefined ? body.type : field.type;
  const nextOptions = body.options !== undefined ? body.options : field.options;
  validateChoiceFieldRules(nextType, nextOptions);

  if (field.is_system && body.type !== undefined && body.type !== field.type) {
    const err = new Error('Cannot change type of a system field');
    err.statusCode = 400;
    throw err;
  }

  const updates = {};
  if (body.label !== undefined) updates.label = body.label.trim();
  if (body.type !== undefined) updates.type = body.type;
  if (body.placeholder !== undefined) updates.placeholder = body.placeholder?.trim() || null;
  if (body.is_required !== undefined) updates.is_required = Boolean(body.is_required);
  if (body.options !== undefined) updates.options = body.options;
  if (body.validation !== undefined) updates.validation = body.validation;

  if (Object.keys(updates).length === 0) {
    const err = new Error('At least one field is required to update');
    err.statusCode = 400;
    throw err;
  }

  await field.update(updates);
  await field.reload();

  return {
    success: true,
    message: 'Form field updated successfully',
    data: serializeField(field),
  };
}

async function deleteField(req) {
  const field = await findFieldForEvent(req.event.id, req.params.fieldId);

  if (field.is_system) {
    const err = new Error('System fields cannot be deleted');
    err.statusCode = 400;
    throw err;
  }

  const removedPosition = field.position;

  await sequelize.transaction(async (transaction) => {
    await field.destroy({ transaction });
    await form_fields.increment('position', {
      by: -1,
      where: {
        event_id: req.event.id,
        position: { [Op.gt]: removedPosition },
      },
      transaction,
    });
  });

  return {
    success: true,
    message: 'Form field deleted successfully',
    data: { id: field.id },
  };
}

async function reorderFields(req) {
  const { orderedIds } = req.body;
  const rows = await form_fields.findAll({ where: { event_id: req.event.id } });
  const existingIds = new Set(rows.map((r) => Number(r.id)));

  if (orderedIds.length !== existingIds.size) {
    const err = new Error('orderedIds must include every form field once');
    err.statusCode = 400;
    throw err;
  }
  for (const id of orderedIds) {
    if (!existingIds.has(Number(id))) {
      const err = new Error('orderedIds contains an invalid field id');
      err.statusCode = 400;
      throw err;
    }
  }

  await sequelize.transaction(async (transaction) => {
    for (let i = 0; i < orderedIds.length; i += 1) {
      await form_fields.update(
        { position: i },
        { where: { id: orderedIds[i], event_id: req.event.id }, transaction }
      );
    }
  });

  return listFields(req);
}

module.exports = {
  listFields,
  getPresets,
  createField,
  updateField,
  deleteField,
  reorderFields,
};