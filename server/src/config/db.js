import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let memoryServer = null;
let connectionPromise = null;

function resolveBinaryConfig() {
  const cachedExe = path.join(os.homedir(), '.cache', 'mongodb-binaries', 'mongod-x64-win32-7.0.14.exe');
  if (fs.existsSync(cachedExe)) {
    return { version: '7.0.14', systemBinary: cachedExe };
  }
  return { version: '7.0.14' };
}

async function startEmbeddedMongo() {
  if (memoryServer) return memoryServer.getUri();

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const isTest = process.env.NODE_ENV === 'test' || env.nodeEnv === 'test';
  const binary = resolveBinaryConfig();

  if (isTest) {
    memoryServer = await MongoMemoryServer.create({
      binary,
      instance: {
        storageEngine: 'wiredTiger',
      },
    });
    return memoryServer.getUri();
  }

  const dbPath = path.join(os.homedir(), '.travelease-mongodb');
  fs.mkdirSync(dbPath, { recursive: true });

  memoryServer = await MongoMemoryServer.create({
    binary,
    instance: {
      dbName: 'travelease',
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });

  console.log(`Embedded local MongoDB started (persistent data dir: ${dbPath})`);
  return memoryServer.getUri();
}

async function cleanupLegacyIndexes(connection) {
  const db = connection?.db;
  if (!db) return;
  const legacyIndexes = [
    ['bookings', 'bookingReference_1'],
    ['payments', 'razorpayOrderId_1'],
  ];
  for (const [colName, idxName] of legacyIndexes) {
    try {
      const cols = await db.listCollections({ name: colName }).toArray();
      if (cols.length === 0) continue;
      const indexes = await db.collection(colName).indexes();
      if (indexes.some((idx) => idx.name === idxName)) {
        await db.collection(colName).dropIndex(idxName);
        console.log(`Dropped stale legacy index ${idxName} on ${colName}`);
      }
    } catch {
      // Non-fatal: continue startup if collection/index cannot be inspected
    }
  }
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    mongoose.set('strictQuery', true);

    if (process.env.NODE_ENV === 'test') {
      const embeddedUri = await startEmbeddedMongo();
      const conn = await mongoose.connect(embeddedUri, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn.connection;
    }

    try {
      const conn = await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: env.hasExplicitMongoUri ? 6000 : 2500,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      await cleanupLegacyIndexes(conn.connection);
      return conn.connection;
    } catch (err) {
      if (env.hasExplicitMongoUri || env.nodeEnv === 'production') {
        throw err;
      }

      console.warn(
        `Local MongoDB at ${env.mongoUri} unavailable (${err.message}). Starting embedded MongoDB instance...`
      );
      const embeddedUri = await startEmbeddedMongo();
      const conn = await mongoose.connect(embeddedUri, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn.connection;
    }
  })();

  try {
    return await connectionPromise;
  } finally {
    connectionPromise = null;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function getDbStatus() {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
