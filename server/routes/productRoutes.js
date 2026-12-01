import express from 'express';
import { body } from 'express-validator';
import {
  getProducts,
  getFeaturedProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  blockUnavailableDates,
  getMyListings,
  getRecommendations,
} from '../controllers/productController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { uploadMiddleware } from '../middleware/upload.js';

const router = express.Router();

router.get('/', optionalAuth, getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/recommendations', optionalAuth, getRecommendations);
router.get('/my/listings', protect, authorize('owner', 'admin'), getMyListings);
router.get('/:id', optionalAuth, getProductById);

router.post(
  '/',
  protect,
  authorize('owner', 'admin'),
  uploadMiddleware.array('images', 6),
  [
    body('title').trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
    body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
    body('dailyPrice').isFloat({ gt: 0 }).withMessage('Daily price must be greater than 0'),
    validateRequest,
  ],
  createProduct
);

router.put(
  '/:id',
  protect,
  authorize('owner', 'admin'),
  uploadMiddleware.array('images', 6),
  updateProduct
);

router.delete('/:id', protect, authorize('owner', 'admin'), deleteProduct);
router.post('/:id/block-dates', protect, authorize('owner', 'admin'), blockUnavailableDates);

export default router;
