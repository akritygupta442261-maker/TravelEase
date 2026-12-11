import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  hasExplicitMongoUri: Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim()),
  mongoUri: (process.env.MONGODB_URI || '').trim() || 'mongodb://127.0.0.1:27017/travelease',
  jwtSecret: process.env.JWT_SECRET || 'travelease_dev_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminRegistrationKey: process.env.ADMIN_REGISTRATION_KEY || 'TRAVELEASE-DEMO-2026',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
};
