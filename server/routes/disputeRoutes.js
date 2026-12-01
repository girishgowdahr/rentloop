import express from 'express';
import {
  createDisputeOrReport,
  getMyDisputes,
  resolveDispute,
} from '../controllers/disputeController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getMyDisputes);
router.post('/', createDisputeOrReport);
router.patch('/:id/resolve', authorize('admin'), resolveDispute);

export default router;
