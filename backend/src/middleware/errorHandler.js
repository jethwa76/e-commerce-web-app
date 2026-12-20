const { ZodError } = require('zod');
const logger = require('../utils/logger');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(422).json({
      success: false,
      message: 'Please check your input and try again.',
      errors: err.flatten().fieldErrors,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format.',
    });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.fromEntries(
      Object.entries(err.errors || {}).map(([key, val]) => [key, [val.message]])
    );
    return res.status(422).json({
      success: false,
      message: 'Validation failed.',
      errors,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Your session is invalid or has expired.',
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body.',
    });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    logger.error('Unhandled API error', {
      method: req.method,
      path: req.originalUrl,
      message: err.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    });
  }

  return res.status(status).json({
    success: false,
    message: status < 500 ? err.message : 'Something went wrong. Please try again later.',
    ...(err.errors ? { errors: err.errors } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
