import express from 'express';
import {
  checkAvailability,
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/check-availability', checkAvailability);
router.use(protect);

router.get('/', getMyBookings);
router.post('/', createBooking);
router.get('/:id', getBookingById);
router.patch('/:id/status', updateBookingStatus);

export default router;
