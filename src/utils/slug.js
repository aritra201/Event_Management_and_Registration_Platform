const slugify = require('slugify');
const { customAlphabet } = require('nanoid');

const suffix = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 5);

async function generateUniqueSlug(name, EventsModel) {
  const base =
    slugify(name, { lower: true, strict: true }).slice(0, 60) || 'event';

  let slug = base;
  let taken = await EventsModel.findOne({ where: { slug }, paranoid: false });
  while (taken) {
    slug = `${base}-${suffix()}`;
    taken = await EventsModel.findOne({ where: { slug }, paranoid: false });
  }

  return slug;
}

module.exports = { generateUniqueSlug };