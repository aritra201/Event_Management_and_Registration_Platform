const { Op } = require('sequelize');
const { ticket_categories, registrations, sequelize } = require('../model/init-models');
const { REGISTRATION_STATUS } = require('../common/constant');

async function countConfirmedForCategory(categoryId) {
  return registrations.count({
    where: {
      ticket_category_id: categoryId,
      status: REGISTRATION_STATUS.CONFIRMED,
    },
  });
}

async function buildCategoryPayload(category, registeredOverride) {
  const data = category.toJSON();
  const registered =
    registeredOverride !== undefined
      ? registeredOverride
      : await countConfirmedForCategory(category.id);

  return {
    id: data.id,
    event_id: data.event_id,
    name: data.name,
    description: data.description,
    quantity: data.quantity,
    position: data.position,
    is_active: data.is_active,
    registered,
    remaining: Math.max(0, data.quantity - registered),
    created_at: data.createdAt,
    updated_at: data.updatedAt,
  };
}

async function loadCategoriesWithSeats(eventId) {
  const rows = await ticket_categories.findAll({
    where: { event_id: eventId },
    order: [
      ['position', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  const countRows = await registrations.findAll({
    attributes: [
      'ticket_category_id',
      [sequelize.fn('COUNT', sequelize.col('id')), 'registered'],
    ],
    where: {
      event_id: eventId,
      status: REGISTRATION_STATUS.CONFIRMED,
    },
    group: ['ticket_category_id'],
    raw: true,
  });

  const registeredByCategory = new Map(
    countRows.map((row) => [Number(row.ticket_category_id), Number(row.registered)])
  );

  return rows.map((row) => {
    const data = row.toJSON();
    const registered = registeredByCategory.get(Number(row.id)) || 0;
    return {
      id: data.id,
      event_id: data.event_id,
      name: data.name,
      description: data.description,
      quantity: data.quantity,
      position: data.position,
      is_active: data.is_active,
      registered,
      remaining: Math.max(0, data.quantity - registered),
    };
  });
}

async function listCategories(req) {
  const data = await loadCategoriesWithSeats(req.event.id);

  return {
    success: true,
    message: 'Ticket categories retrieved successfully',
    data,
  };
}

async function findCategoryForEvent(eventId, categoryId) {
  const category = await ticket_categories.findOne({
    where: { id: categoryId, event_id: eventId },
  });
  if (!category) {
    const err = new Error('Ticket category not found');
    err.statusCode = 404;
    throw err;
  }
  return category;
}

function isUniqueNameError(err) {
  return err.name === 'SequelizeUniqueConstraintError';
}

async function createCategory(req) {
  const { name, description, quantity, is_active: isActive } = req.body;

  const maxPos = await ticket_categories.max('position', {
    where: { event_id: req.event.id },
  });
  const position = Number.isFinite(maxPos) ? maxPos + 1 : 0;

  try {
    const category = await ticket_categories.create({
      event_id: req.event.id,
      name: name.trim(),
      description: description?.trim() || null,
      quantity,
      position,
      is_active: isActive !== undefined ? Boolean(isActive) : true,
    });

    return {
      success: true,
      message: 'Ticket category created successfully',
      data: await buildCategoryPayload(category, 0),
    };
  } catch (err) {
    if (isUniqueNameError(err)) {
      const e = new Error('A ticket category with this name already exists for this event');
      e.statusCode = 409;
      throw e;
    }
    throw err;
  }
}

async function updateCategory(req) {
  const category = await findCategoryForEvent(req.event.id, req.params.categoryId);
  const body = req.body;

  if (body.quantity !== undefined) {
    const registered = await countConfirmedForCategory(category.id);
    if (body.quantity < registered) {
      const err = new Error(
        `quantity cannot be less than current registrations (${registered})`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  const updates = {};
  if (body.name !== undefined) updates.name = body.name.trim();
  if (body.description !== undefined) updates.description = body.description?.trim() || null;
  if (body.quantity !== undefined) updates.quantity = body.quantity;
  if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

  if (Object.keys(updates).length === 0) {
    const err = new Error('At least one field is required to update');
    err.statusCode = 400;
    throw err;
  }

  try {
    await category.update(updates);
    await category.reload();

    return {
      success: true,
      message: 'Ticket category updated successfully',
      data: await buildCategoryPayload(category),
    };
  } catch (err) {
    if (isUniqueNameError(err)) {
      const e = new Error('A ticket category with this name already exists for this event');
      e.statusCode = 409;
      throw e;
    }
    throw err;
  }
}

async function deleteCategory(req) {
  const category = await findCategoryForEvent(req.event.id, req.params.categoryId);

  const registrationCount = await registrations.count({
    where: { ticket_category_id: category.id },
  });

  if (registrationCount > 0) {
    const err = new Error(
      'Cannot delete a ticket category that has registrations; deactivate it instead'
    );
    err.statusCode = 400;
    throw err;
  }

  const removedPosition = category.position;

  await sequelize.transaction(async (transaction) => {
    await category.destroy({ transaction });
    await ticket_categories.increment('position', {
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
    message: 'Ticket category deleted successfully',
    data: { id: category.id },
  };
}

module.exports = {
  loadCategoriesWithSeats,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};