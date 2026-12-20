const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connects to MongoDB Atlas using MONGO_URI from environment variables.
 * Throws explicitly when MONGO_URI is missing or connection fails.
 */
async function connectDB(uri = env.mongoUri) {
  if (!uri) {
    throw new Error('MONGO_URI is not set. Define it in your .env file.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri);
  if (!env.isTest) {
    console.log(`MongoDB connected: ${connection.connection.host}`);
  }
  return connection;
}

/**
 * Gracefully closes the active Mongoose connection.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = { connectDB, disconnectDB };
