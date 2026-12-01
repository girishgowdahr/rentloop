import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rentloop',
  jwtSecret: process.env.JWT_SECRET || 'rentloop_dev_jwt_secret_change_in_production_2026',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  jwtResetSecret: process.env.JWT_RESET_SECRET || 'rentloop_dev_reset_secret_change_in_production_2026',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  aiProviderApiKey: process.env.AI_PROVIDER_API_KEY || '',
  aiProviderModel: process.env.AI_PROVIDER_MODEL || '',
};

export const hasCloudinaryConfig = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
);

export const hasRazorpayConfig = Boolean(env.razorpayKeyId && env.razorpayKeySecret);
