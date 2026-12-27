const dotenv = require('dotenv');
const crypto = require('crypto');
const path = require('path');

// Load backend/.env regardless of cwd, falling back to a root .env if present.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

// Never silently use a weak hardcoded JWT secret in production.
let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  jwtSecret = isTest
    ? 'test-only-jwt-secret-key-at-least-32-chars'
    : crypto.createHash('sha256').update(`shopsphere-dev-${process.cwd()}`).digest('hex');
}

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const config = {
  env: NODE_ENV,
  isProduction,
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.AUTH_COOKIE_NAME || 'ss_session',
  cookieSameSite: process.env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax'),
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProduction,
  allowedOrigins,
  freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD) || 2000,
  flatShippingFee: Number(process.env.FLAT_SHIPPING_FEE) || 99,
  taxRate: Number(process.env.TAX_RATE) || 0.05,
  stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
};

module.exports = config;
