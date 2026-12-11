import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || undefined;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation error';
    details = Object.values(err.errors).map((e) => e.message);
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
  } else if (
    err.name === 'MongooseServerSelectionError' ||
    (err.message && err.message.includes('buffering timed out'))
  ) {
    statusCode = 503;
    message = 'Database service is unavailable. Please verify MongoDB connectivity and try again.';
  }

  const payload = { success: false, message };
  if (details) payload.details = details;
  if (env.nodeEnv === 'development' && err.stack) payload.stack = err.stack;

  res.status(statusCode).json(payload);
}
