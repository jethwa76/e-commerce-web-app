const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const protect = asyncHandler(async (req, res, next) => { const token = req.headers.authorization?.replace('Bearer ', ''); if (!token) return res.status(401).json({ success: false, message: 'Authentication required' }); const decoded = jwt.verify(token, process.env.JWT_SECRET || 'development-secret'); req.user = await User.findById(decoded.id); if (!req.user || !req.user.isActive) return res.status(401).json({ success: false, message: 'Account unavailable' }); next(); });
const allow = (...roles) => (req, res, next) => roles.includes(req.user?.role) ? next() : res.status(403).json({ success: false, message: 'Insufficient permissions' });
module.exports = { protect, allow, asyncHandler };
