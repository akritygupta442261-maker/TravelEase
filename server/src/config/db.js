import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export async function connectDB() {
  if (isConnected) return mongoose.connection;

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 6000,
  });

  isConnected = true;
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn.connection;
}

export function getDbStatus() {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
