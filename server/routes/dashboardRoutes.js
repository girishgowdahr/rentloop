import express from 'express';
import {
  getRenterDashboard,
  getOwnerDashboard,
} from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/renter', getRenterDashboard);
router.get('/owner', authorize('owner', 'admin'), getOwnerDashboard);

export default router;
