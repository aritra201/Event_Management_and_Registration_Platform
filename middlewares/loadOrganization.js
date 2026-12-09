const { organizations } = require('../model/init-models');
const { ORG_STATUS } = require('../common/constant');
const { error } = require('../utils/responseBuilder');

// Requires authMiddleware first. Sets req.org for the logged-in user's organization.
async function loadOrganization(req, res, next) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return error.unauthorized(res, 'Authentication required');
    }

    const org = await organizations.findOne({ where: { user_id: userId } });
    if (!org) {
      return error.notFound(res, 'Organization not found');
    }

    if (org.status === ORG_STATUS.INACTIVE) {
      return error.forbidden(res, 'Organization is inactive');
    }

    req.org = org;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { loadOrganization };