import express from 'express';
import {
  createPaymentOrder,
  verifyPayment,
  getMyPayments,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getMyPayments);
router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPayment);

export default router;
