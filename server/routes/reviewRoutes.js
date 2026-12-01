import express from 'express';
import {
  createReview,
  getProductReviews,
  getUserReviews,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/product/:productId', getProductReviews);
router.get('/user/:userId', getUserReviews);
router.post('/', protect, createReview);

export default router;
