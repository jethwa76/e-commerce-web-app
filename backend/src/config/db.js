const mongoose = require('mongoose');

async function connectDatabase() {
  if (!process.env.MONGODB_URI) return false;
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.info('MongoDB connected');
    return true;
  } catch (error) {
    console.warn(`MongoDB unavailable; API is in read-only demo mode: ${error.message}`);
    return false;
  }
}
module.exports = { connectDatabase };
