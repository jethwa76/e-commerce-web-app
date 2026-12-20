const mongoose = require('mongoose');
const config = require('./env');
const logger = require('../utils/logger');

let supportsTransactions = false;

async function detectTransactionSupport() {
  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }
  return supportsTransactions;
}

async function connectDatabase(uri = config.mongoUri) {
  if (!uri) {
    logger.warn('MONGODB_URI is not set. API will serve read-only demo catalog for browsing; write/auth endpoints require MongoDB.');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      autoIndex: !config.isProduction,
    });
    await detectTransactionSupport();
    logger.info('MongoDB connected', {
      database: mongoose.connection.name,
      transactions: supportsTransactions,
    });
    return true;
  } catch (error) {
    logger.warn('MongoDB unavailable; running without active database connection', {
      error: error.message,
    });
    return false;
  }
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

function canUseTransactions() {
  return isDbConnected() && supportsTransactions;
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  isDbConnected,
  canUseTransactions,
  detectTransactionSupport,
};
