import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.warn(
      `Warning: MongoDB connection failed (${err.message}). API server will start, but DB routes require a valid MONGODB_URI.`
    );
  }

  app.listen(env.port, () => {
    console.log(`TravelEase API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer();
