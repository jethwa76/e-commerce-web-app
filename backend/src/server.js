const config = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const app = require('./app');
const logger = require('./utils/logger');

let server;

async function start() {
  await connectDatabase();
  server = app.listen(config.port, () => {
    logger.info(`ShopSphere API listening on port ${config.port}`, {
      env: config.env,
      origins: config.allowedOrigins,
    });
  });
}

async function shutdown(signal) {
  logger.info(`Received ${signal}; shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start().catch((error) => {
  logger.error('Failed to start server', { message: error.message });
  process.exit(1);
});
