const isTest = process.env.NODE_ENV === 'test';

function format(level, message, meta) {
  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    ...(meta && Object.keys(meta).length ? { meta } : {}),
  };
  return JSON.stringify(entry);
}

const logger = {
  info(message, meta) {
    if (!isTest) console.info(format('info', message, meta));
  },
  warn(message, meta) {
    if (!isTest) console.warn(format('warn', message, meta));
  },
  error(message, meta) {
    if (!isTest) console.error(format('error', message, meta));
  },
};

module.exports = logger;
