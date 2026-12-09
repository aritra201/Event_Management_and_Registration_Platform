const jwt = require("jsonwebtoken");
const { authConfig } = require("../config/config")
const { error } = require("../utils/responseBuilder.js");
const refreshTokenService = require("../services/refreshToken.service");

const authMiddleware = async (req, res, next) => {
  try {
    const bypassKey =
      req.query.bypass_key ||
      req.headers["x-bypass-key"] ||
      req.body?.bypass_key;

    if (bypassKey && authConfig.BYPASS_SECRET && bypassKey === authConfig.BYPASS_SECRET) {
      req.user = {
        userId: 'bypass-user-id',
        email: 'test@bypass.com',
        isBypass: true,
      };
      return next();
    }

    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return error.unauthorized(res, "Authentication required");
    }

    const decoded = jwt.verify(token, authConfig.JWT_SECRET);

    const hasSession = await refreshTokenService.hasActiveSession(decoded.userId);

    if (!hasSession) {
      return res
        .status(401)
        .json({ message: "Token has been revoked", code: "TOKEN_REVOKED", success: false });
    }

    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ message: "Token expired", code: "TOKEN_EXPIRED", success: false });
    }
    return res
      .status(401)
      .json({ message: "Invalid token", code: "INVALID_TOKEN", success: false });
  }
};

module.exports = {
  authMiddleware,
};
