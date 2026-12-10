const slugify = require('slugify');
const { customAlphabet } = require('nanoid');

const suffix = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 4);

function labelToFieldKey(label) {
  const base =
    slugify(label, { lower: true, strict: true, replacement: '_' }).slice(0, 60) ||
    'field';
  return base.replace(/-/g, '_');
}

async function generateUniqueFieldKey(label, eventId, FormFieldsModel, excludeId = null) {
  const key = labelToFieldKey(label);
  let candidate = key;
  let existing = await FormFieldsModel.findOne({
    where: { event_id: eventId, field_key: candidate },
  });
  while (existing && !(excludeId && Number(existing.id) === Number(excludeId))) {
    candidate = `${key}_${suffix()}`;
    existing = await FormFieldsModel.findOne({
      where: { event_id: eventId, field_key: candidate },
    });
  }
  return candidate;
}

module.exports = { labelToFieldKey, generateUniqueFieldKey };