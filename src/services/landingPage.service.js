const { Op } = require('sequelize');
const { landing_pages, landing_sections, sequelize } = require('../model/init-models');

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

async function findSectionForEvent(eventId, sectionId) {
  const { page } = await getLandingPageForEvent(eventId);
  const section = await landing_sections.findOne({
    where: { id: sectionId, landing_page_id: page.id },
  });
  if (!section) {
    const err = new Error('Section not found');
    err.statusCode = 404;
    throw err;
  }
  return { page, section };
}

async function addSection(req) {
  const { page, sections } = await getLandingPageForEvent(req.event.id);
  const { type, title, content, is_visible: isVisible } = req.body;

  const nextPosition =
    sections.length === 0
      ? 0
      : Math.max(...sections.map((s) => s.position)) + 1;

  const section = await landing_sections.create({
    landing_page_id: page.id,
    type,
    title: title?.trim() || null,
    content: content || {},
    position: nextPosition,
    is_visible: isVisible !== undefined ? Boolean(isVisible) : true,
  });

  const allSections = await landing_sections.findAll({
    where: { landing_page_id: page.id },
    order: [['position', 'ASC'], ['id', 'ASC']],
  });

  return {
    success: true,
    message: 'Section added successfully',
    data: serializeLandingPage(page, allSections),
  };
}

async function updateSection(req) {
  const sectionId = req.params.sectionId;
  const { page, section } = await findSectionForEvent(req.event.id, sectionId);
  const { title, content, is_visible: isVisible } = req.body;

  const updates = {};
  if (title !== undefined) updates.title = title?.trim() || null;
  if (content !== undefined) updates.content = content;
  if (isVisible !== undefined) updates.is_visible = Boolean(isVisible);

  if (Object.keys(updates).length === 0) {
    const err = new Error('At least one field is required to update');
    err.statusCode = 400;
    throw err;
  }

  await section.update(updates);

  const allSections = await landing_sections.findAll({
    where: { landing_page_id: page.id },
    order: [['position', 'ASC'], ['id', 'ASC']],
  });

  return {
    success: true,
    message: 'Section updated successfully',
    data: serializeLandingPage(page, allSections),
  };
}

async function deleteSection(req) {
  const sectionId = req.params.sectionId;
  const { page, section } = await findSectionForEvent(req.event.id, sectionId);
  const removedPosition = section.position;

  await sequelize.transaction(async (transaction) => {
    await section.destroy({ transaction });
    await landing_sections.increment('position', {
      by: -1,
      where: {
        landing_page_id: page.id,
        position: { [Op.gt]: removedPosition },
      },
      transaction,
    });
  });

  const allSections = await landing_sections.findAll({
    where: { landing_page_id: page.id },
    order: [['position', 'ASC'], ['id', 'ASC']],
  });

  return {
    success: true,
    message: 'Section removed successfully',
    data: serializeLandingPage(page, allSections),
  };
}

async function reorderSections(req) {
  const { orderedIds } = req.body;
  const { page, sections } = await getLandingPageForEvent(req.event.id);

  const existingIds = new Set(sections.map((s) => Number(s.id)));
  if (orderedIds.length !== existingIds.size) {
    const err = new Error('orderedIds must include every section once');
    err.statusCode = 400;
    throw err;
  }
  for (const id of orderedIds) {
    if (!existingIds.has(Number(id))) {
      const err = new Error('orderedIds contains an invalid section id');
      err.statusCode = 400;
      throw err;
    }
  }

  await sequelize.transaction(async (transaction) => {
    for (let i = 0; i < orderedIds.length; i += 1) {
      await landing_sections.update(
        { position: i },
        { where: { id: orderedIds[i], landing_page_id: page.id }, transaction }
      );
    }
  });

  const allSections = await landing_sections.findAll({
    where: { landing_page_id: page.id },
    order: [['position', 'ASC'], ['id', 'ASC']],
  });

  return {
    success: true,
    message: 'Sections reordered successfully',
    data: serializeLandingPage(page, allSections),
  };
}

module.exports = {
  getLandingPageForEvent,
  serializeLandingPage,
  getLandingPage,
  updateLandingPage,
  addSection,
  updateSection,
  deleteSection,
  reorderSections,
};