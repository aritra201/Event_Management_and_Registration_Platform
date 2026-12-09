const { landing_pages, landing_sections } = require('../model/init-models');

function serializeSection(section) {
  const data = section.toJSON();
  return {
    id: data.id,
    type: data.type,
    title: data.title,
    content: data.content,
    position: data.position,
    is_visible: data.is_visible,
    created_at: data.createdAt,
    updated_at: data.updatedAt,
  };
}

function serializeLandingPage(page, sections) {
  const data = page.toJSON();
  return {
    id: data.id,
    event_id: data.event_id,
    template: data.template,
    heading: data.heading,
    subheading: data.subheading,
    hero_image_url: data.hero_image_url,
    cta_text: data.cta_text,
    highlights: data.highlights,
    theme: data.theme,
    seo_title: data.seo_title,
    seo_description: data.seo_description,
    created_at: data.createdAt,
    updated_at: data.updatedAt,
    sections: sections.map(serializeSection),
  };
}

async function getLandingPageForEvent(eventId) {
  const page = await landing_pages.findOne({ where: { event_id: eventId } });
  if (!page) {
    const err = new Error('Landing page not found');
    err.statusCode = 404;
    throw err;
  }

  const sections = await landing_sections.findAll({
    where: { landing_page_id: page.id },
    order: [['position', 'ASC'], ['id', 'ASC']],
  });

  return { page, sections };
}

async function getLandingPage(req) {
  const { page, sections } = await getLandingPageForEvent(req.event.id);
  return {
    success: true,
    message: 'Landing page retrieved successfully',
    data: serializeLandingPage(page, sections),
  };
}

async function updateLandingPage(req) {
  const { page, sections } = await getLandingPageForEvent(req.event.id);
  const body = req.body;

  const updates = {};
  const allowed = [
    'template',
    'heading',
    'subheading',
    'hero_image_url',
    'cta_text',
    'highlights',
    'theme',
    'seo_title',
    'seo_description',
  ];

  for (const key of allowed) {
    if (body[key] !== undefined) {
      updates[key] = body[key];
    }
  }

  if (Object.keys(updates).length === 0) {
    const err = new Error('At least one field is required to update');
    err.statusCode = 400;
    throw err;
  }

  await page.update(updates);
  await page.reload();

  return {
    success: true,
    message: 'Landing page updated successfully',
    data: serializeLandingPage(page, sections),
  };
}

module.exports = { getLandingPage, updateLandingPage };