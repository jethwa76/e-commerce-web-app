const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { isDbConnected } = require('../config/db');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../utils/apiError');
const { extractToken } = require('../services/authCookie');

const requireDatabase = (_req, _res, next) => {
  if (!isDbConnected()) {
    return next(
      new ApiError(503, 'Database is currently unavailable. Configure MONGODB_URI to use this feature.')
    );
  }
  return next();
};

const protect = asyncHandler(async (req, _res, next) => {
  if (!isDbConnected()) {
    throw new ApiError(503, 'Database is currently unavailable. Authentication requires MongoDB.');
  }

  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session is invalid or has expired. Please sign in again.');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account not found or has been deactivated.');
  }

  req.user = user;
  next();
});

const allow = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  return next();
};

module.exports = { requireDatabase, protect, allow, asyncHandler };
