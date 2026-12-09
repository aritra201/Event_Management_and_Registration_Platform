const userService = require("../services/user.service");
const { error, success } = require("../utils/responseBuilder");

async function getUserProfile(req, res) {
  try {
    const result = await userService.getUserProfile(req);
    return success.ok(res, result.message, result.data);
  } catch (err) {
    if (err.statusCode === 401) {
      return error.unauthorized(res, err.message);
    }
    if (err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, "Failed to retrieve user profile", err);
  }
}

module.exports = {
  getUserProfile,
};
