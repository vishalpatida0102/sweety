const jwt = require('jsonwebtoken');
const config = require('../config');
const AppError = require('../utils/AppError');

/** Requires a valid "Authorization: Bearer <token>" header and sets req.user. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'Please log in to continue.'));
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(new AppError(401, 'Your session has expired. Please log in again.'));
  }
}

/** Use after requireAuth: only lets the given role through. */
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return next(new AppError(403, 'You do not have access to this page.'));
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
