import express from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  getDemoAuthStatus,
  loginDemo,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  logout,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { uploadMiddleware } from '../middleware/upload.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    validateRequest,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest,
  ],
  login
);

router.get('/demo', getDemoAuthStatus);
router.post(
  '/demo',
  [
    body('role')
      .trim()
      .isIn(['renter', 'owner'])
      .withMessage('Demo role must be renter or owner'),
    validateRequest,
  ],
  loginDemo
);

router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, uploadMiddleware.single('avatar'), updateProfile);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

export default router;
