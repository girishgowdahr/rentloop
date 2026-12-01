import express from 'express';
import {
  getAdminOverview,
  getAllUsers,
  toggleUserSuspension,
  getAllListingsAdmin,
  moderateListing,
  getAllBookingsAdmin,
  getAllPaymentsAdmin,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/users', getAllUsers);
router.patch('/users/:id/toggle-suspension', toggleUserSuspension);
router.get('/listings', getAllListingsAdmin);
router.patch('/listings/:id/moderate', moderateListing);
router.get('/bookings', getAllBookingsAdmin);
router.get('/payments', getAllPaymentsAdmin);
router.get('/audit-logs', getAuditLogs);

export default router;
