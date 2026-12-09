const { users } = require('../model/init-models');

async function getMe(req) {
  const userId = req.user?.userId;
  const org = req.org;

  const user = await users.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const orgData = org.toJSON();
  const { password_hash, attributes, ...userPublic } = user.toJSON();

  return {
    success: true,
    message: 'Organization profile retrieved successfully',
    data: {
      organization: {
        id: orgData.id,
        name: orgData.name,
        description: orgData.description,
        phone: orgData.phone,
        logo_url: orgData.logo_url,
        status: orgData.status,
        created_at: orgData.createdAt,
        updated_at: orgData.updatedAt,
      },
      user: {
        id: userPublic.id,
        email: userPublic.email,
        phone: userPublic.phone,
        status: userPublic.status,
        role_id: userPublic.role_id,
      },
    },
  };
}

module.exports = { getMe };