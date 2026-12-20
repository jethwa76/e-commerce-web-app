const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const config = require('./config/env');
const { isDbConnected, canUseTransactions } = require('./config/db');
const { sanitizeRequest } = require('./utils/sanitize');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser requests (curl, healthchecks, tests) or configured origins.
      if (!origin) return callback(null, true);
      if (config.allowedOrigins.includes(origin) || config.allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      if (!config.isProduction && origin.startsWith('http://localhost:')) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '50kb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

if (!config.isTest) {
  app.use(morgan(config.isProduction ? 'combined' : 'tiny'));
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.isProduction ? 300 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, message: 'Too many requests. Please slow down and try again.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.isProduction ? 30 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  const dbConnected = isDbConnected();
  res.json({
    success: true,
    status: dbConnected ? 'healthy' : 'degraded-demo-mode',
    environment: config.env,
    database: {
      connected: dbConnected,
      transactions: canUseTransactions(),
    },
    payments: {
      stripeConfigured: config.stripeConfigured,
      mode: config.stripeConfigured ? 'stripe' : 'demo',
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/admin', require('./routes/admin'));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
