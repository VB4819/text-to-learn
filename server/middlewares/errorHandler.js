import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // express-oauth2-jwt-bearer errors carry `status`
  let status = err.statusCode || err.status || 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id';
  } else if (err.name === 'ValidationError') {
    status = 400;
  } else if (status === 401 || err.name === 'UnauthorizedError' || err.name === 'InvalidTokenError') {
    status = 401;
    console.warn('[auth] token rejected:', err.message);
    message = 'Please log in again (missing or invalid access token).';
  }

  if (status >= 500 && !err.statusCode) console.error('[error]', err);

  res.status(status).json({
    error: status >= 500 && env.isProduction && !err.statusCode ? 'Internal server error' : message,
    ...(err.details ? { details: err.details } : {}),
  });
}
