import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { fileURLToPath } from 'url';
import { env, hasCloudinaryConfig } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const localUploadDir = path.resolve(__dirname, '../uploads');

if (!fs.existsSync(localUploadDir)) {
  fs.mkdirSync(localUploadDir, { recursive: true });
}

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, localUploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, WEBP, GIF, and SVG images are allowed'), false);
  }
};

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

export const persistUploadedFiles = async (files = [], req = null) => {
  if (!files || files.length === 0) return [];

  const results = [];
  for (const file of files) {
    if (hasCloudinaryConfig) {
      try {
        const uploaded = await cloudinary.uploader.upload(file.path, {
          folder: 'rentloop/products',
          resource_type: 'image',
        });
        fs.unlink(file.path, () => {});
        results.push({ url: uploaded.secure_url, publicId: uploaded.public_id });
        continue;
      } catch {
        // Fallback to local if Cloudinary upload fails
      }
    }
    const baseUrl = req ? `${req.protocol}://${req.get('host')}` : '';
    results.push({
      url: `${baseUrl}/uploads/${file.filename}`,
      publicId: `local:${file.filename}`,
    });
  }
  return results;
};
