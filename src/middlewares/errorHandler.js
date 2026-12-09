const { node_env } = require('../config/config');

const errorHandler = (err, req, res, next) => {
  if (err.statusCode && !res.headersSent) {
    const statusCode = err.statusCode;
    const message = err.message || 'Request failed';
    return res.status(statusCode).json({ success: false, message });
  }

  const statusCode = err.statusCode || err.status || 500;
  const isServerError = statusCode >= 500;

  const message =
    isServerError && node_env === 'production'
      ? 'Internal server error'
      : err.message || 'Server Error';

  const response = {
    success: false,
    message,
  };

  if (err.errors) {
    response.errors = err.errors;
  }

  if (node_env !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;