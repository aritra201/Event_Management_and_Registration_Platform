const { error } = require('../utils/responseBuilder');

function requireRole(roleId) {
  return (req, res, next) => {
    if (req.user?.role !== roleId) {
      return error.forbidden(res, 'You do not have permission to access this resource');
    }
    next();
  };
}

module.exports = { requireRole };