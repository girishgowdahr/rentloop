import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');

export const parseClientOrigins = (rawClientUrl) => {
  if (!rawClientUrl) return [];
  return rawClientUrl
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientOrigins: parseClientOrigins(process.env.CLIENT_URL || 'http://localhost:5173'),
  mongoUri:
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/rentloop',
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
  enableDemoAuth: process.env.ENABLE_DEMO_AUTH === 'true',
  demoRenterEmail: (process.env.DEMO_RENTER_EMAIL || 'ananya@rentloop.demo').trim().toLowerCase(),
  demoRenterPassword: process.env.DEMO_RENTER_PASSWORD || '',
  demoOwnerEmail: (process.env.DEMO_OWNER_EMAIL || 'arjun@rentloop.demo').trim().toLowerCase(),
  demoOwnerPassword: process.env.DEMO_OWNER_PASSWORD || '',
};

const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

/**
 * Shared CORS origin validator for Express HTTP routes and Socket.IO.
 * Allows configured CLIENT_URL origins, Cloudflare Pages preview subdomains
 * belonging to the configured *.pages.dev project, and local dev origins.
 */
export const isCorsOriginAllowed = (origin) => {
  if (!origin) return true; // Non-browser tools, curl, health checks
  const normalized = normalizeOrigin(origin);
  const allowedList = [...new Set([...env.clientOrigins, ...LOCAL_DEV_ORIGINS])];

  if (allowedList.includes('*') || allowedList.includes(normalized)) {
    return true;
  }

  for (const configured of env.clientOrigins) {
    try {
      const parsedConfigured = new URL(configured);
      const parsedIncoming = new URL(normalized);
      if (
        parsedConfigured.protocol === 'https:' &&
        parsedIncoming.protocol === 'https:' &&
        parsedConfigured.hostname.endsWith('.pages.dev') &&
        parsedIncoming.hostname.endsWith(`.${parsedConfigured.hostname}`)
      ) {
        return true;
      }
    } catch {
      // Ignore malformed origin URLs
    }
  }

  return false;
};

export const corsOriginHandler = (origin, callback) => {
  if (isCorsOriginAllowed(origin)) {
    return callback(null, true);
  }
  return callback(new Error(`CORS origin not allowed: ${origin}`));
};

export const hasCloudinaryConfig = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
);

export const hasRazorpayConfig = Boolean(env.razorpayKeyId && env.razorpayKeySecret);
