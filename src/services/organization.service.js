const { users, organizations } = require('../model/init-models');
const constants = require('../common/constant');
const { normalizeCountryCode } = require('../model/dto/phone.dto');

function buildProfileData(org, user) {
  const orgData = org.toJSON();
  const { password_hash, attributes, ...userPublic } = user.toJSON();

  return {
    organization: {
      id: orgData.id,
      name: orgData.name,
      description: orgData.description,
      country_code: orgData.country_code,
      phone: orgData.phone,
      logo_url: orgData.logo_url,
      status: orgData.status,
      created_at: orgData.createdAt,
      updated_at: orgData.updatedAt,
    },
    user: {
      id: userPublic.id,
      email: userPublic.email,
      country_code: userPublic.country_code,
      phone: userPublic.phone,
      status: userPublic.status,
      role_id: userPublic.role_id,
    },
  };
}

async function getMe(req) {
  const userId = req.user?.userId;
  const user = await users.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  return {
    success: true,
    message: 'Organization profile retrieved successfully',
    data: buildProfileData(req.org, user),
  };
}

async function updateMe(req) {
  const userId = req.user?.userId;
  const org = req.org;
  const { name, description, country_code: countryCode, phone, logo_url: logoUrl } = req.body;

  const orgUpdates = {};
  if (name !== undefined) orgUpdates.name = name.trim();
  if (description !== undefined) orgUpdates.description = description?.trim() || null;
  if (countryCode !== undefined) orgUpdates.country_code = normalizeCountryCode(countryCode);
  if (phone !== undefined) orgUpdates.phone = phone.trim();
  if (logoUrl !== undefined) orgUpdates.logo_url = logoUrl || null;

  if (Object.keys(orgUpdates).length === 0) {
    const err = new Error('At least one field is required to update');
    err.statusCode = 400;
    throw err;
  }

  const transaction = await users.sequelize.transaction();
  try {
    await org.update(orgUpdates, { transaction });

    const userPatch = {};
    if (orgUpdates.phone !== undefined) userPatch.phone = orgUpdates.phone;
    if (orgUpdates.country_code !== undefined) userPatch.country_code = orgUpdates.country_code;
    if (Object.keys(userPatch).length) {
      await users.update(userPatch, { where: { id: userId }, transaction });
    }

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }

  await org.reload();
  const user = await users.findByPk(userId);

  return {
    success: true,
    message: 'Organization profile updated successfully',
    data: buildProfileData(org, user),
  };
}

async function setupOrganization(req) {
  const userId = req.user?.userId;
  const user = await users.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  if (user.role_id !== constants.ROLE.ORG) {
    const err = new Error('Only organization accounts can create an organization profile');
    err.statusCode = 403;
    throw err;
  }

  const existingOrg = await organizations.findOne({ where: { user_id: userId } });
  if (existingOrg) {
    const err = new Error('Organization already exists for this account');
    err.statusCode = 409;
    throw err;
  }

  const {
    name,
    description,
    country_code: countryCode,
    phone,
  } = req.body;

  const normalizedCountryCode = normalizeCountryCode(countryCode);
  const trimmedPhone = String(phone).trim();

  const org = await organizations.create({
    user_id: userId,
    name: name.trim(),
    description: description?.trim() || null,
    country_code: normalizedCountryCode,
    phone: trimmedPhone,
    logo_url: null,
    status: constants.ORG_STATUS.ACTIVE,
  });

  await user.update({
    country_code: normalizedCountryCode,
    phone: trimmedPhone,
  });
  await user.reload();

  return {
    success: true,
    message: 'Organization created successfully',
    data: buildProfileData(org, user),
  };
}

module.exports = { getMe, updateMe, setupOrganization };