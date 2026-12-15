
import mongoose from 'mongoose';
import { env } from './config/env.js';

mongoose.set('strictQuery', true);

let connectionPromise = null;

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing from the root .env file.');
  }

  connectionPromise = mongoose
    .connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 10000,
      maxPoolSize: 12,
      minPoolSize: 0,
      maxIdleTimeMS: 60000
    })
    .then(() => {
      console.log('MongoDB connected successfully.');
      return mongoose.connection;
    })
    .catch((error) => {
      console.error('MongoDB connection failed:', error.message);
      throw error;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
