import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { seedIfEmpty } from './utils/seedHelper.js';

async function startServer() {
  try {
    await connectDB();
    const { seeded } = await seedIfEmpty();
    if (seeded) {
      console.log('Seeded empty TravelEase database with default catalog and demo accounts.');
    }
  } catch (err) {
    console.warn(
      `Warning: MongoDB connection failed (${err.message}). API server will start, but DB routes require a valid MONGODB_URI.`
    );
  }

  const server = app.listen(env.port, () => {
    console.log(`TravelEase API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDB().catch(() => {});
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
