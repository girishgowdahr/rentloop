import { Booking } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  checkProductAvailability,
  createBookingSafely,
  VALID_BOOKING_TRANSITIONS,
} from '../services/bookingService.js';
import { createAndEmitNotification, getSocketIO } from '../services/notificationService.js';
import { logAudit } from '../utils/audit.js';

export const checkAvailability = asyncHandler(async (req, res) => {
  const { productId, startDate, endDate } = req.body;
  if (!productId || !startDate || !endDate) {
    throw new AppError('productId, startDate, and endDate are required.', 400);
  }

  const result = await checkProductAvailability({ productId, startDate, endDate });

  if (!result.available) {
    return res.json({
      success: true,
      available: false,
      reason: result.reason,
    });
  }

  res.json({
    success: true,
    available: true,
    pricing: {
      totalDays: result.totalDays,
      dailyPrice: result.dailyPrice,
      rentalCost: result.rentalCost,
      securityDeposit: result.securityDeposit,
      platformFee: result.platformFee,
      totalAmount: result.totalAmount,
    },
  });
});

export const createBooking = asyncHandler(async (req, res) => {
  const { productId, startDate, endDate, renterNote } = req.body;
  if (!productId || !startDate || !endDate) {
    throw new AppError('Product ID, start date, and end date are required.', 400);
  }

  const { booking, product } = await createBookingSafely({
    productId,
    renterId: req.user._id,
    startDate,
    endDate,
    renterNote: renterNote || '',
  });

  // Notify owner in real time
  await createAndEmitNotification({
    recipient: product.owner,
    sender: req.user._id,
    type: 'BOOKING_REQUEST',
    title: 'New Booking Request',
    message: `${req.user.name} requested to rent "${product.title}" (${booking.totalDays} day(s)).`,
    link: '/dashboard/owner?tab=bookings',
    relatedId: booking._id,
  });

  const io = getSocketIO();
  if (io) {
    io.to(`user:${product.owner.toString()}`).emit('booking:updated', {
      bookingId: booking._id,
      status: booking.status,
    });
  }

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'BOOKING_CREATED',
    targetType: 'Booking',
    targetId: booking._id,
    details: {
      bookingCode: booking.bookingCode,
      productId: product._id,
      startDate: booking.startDate,
      endDate: booking.endDate,
      totalAmount: booking.totalAmount,
    },
  });

  const populated = await Booking.findById(booking._id)
    .populate('product', 'title images dailyPrice securityDeposit pickupLocation')
    .populate('renter', 'name email avatar ratingAverage')
    .populate('owner', 'name email avatar ratingAverage');

  res.status(201).json({ success: true, booking: populated });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { roleView, status } = req.query;
  const filter = {};

  if (roleView === 'owner' || req.user.role === 'owner') {
    if (roleView === 'renter') {
      filter.renter = req.user._id;
    } else {
      filter.owner = req.user._id;
    }
  } else {
    filter.renter = req.user._id;
  }

  if (status && status !== 'ALL') {
    filter.status = status;
  }

  const bookings = await Booking.find(filter)
    .populate('product', 'title slug images dailyPrice securityDeposit pickupLocation categorySlug')
    .populate('renter', 'name email avatar phone ratingAverage')
    .populate('owner', 'name email avatar phone ratingAverage')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, bookings });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('product', 'title slug images dailyPrice securityDeposit pickupLocation owner')
    .populate('renter', 'name email avatar phone ratingAverage')
    .populate('owner', 'name email avatar phone ratingAverage');

  if (!booking) throw new AppError('Booking not found.', 404);

  const isParticipant =
    String(booking.renter._id) === String(req.user._id) ||
    String(booking.owner._id) === String(req.user._id);

  if (!isParticipant && req.user.role !== 'admin') {
    throw new AppError('Not authorized to view this booking.', 403);
  }

  res.json({ success: true, booking });
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const booking = await Booking.findById(req.params.id).populate('product', 'title');

  if (!booking) throw new AppError('Booking not found.', 404);

  const isOwner = String(booking.owner) === String(req.user._id);
  const isRenter = String(booking.renter) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isRenter && !isAdmin) {
    throw new AppError('Not authorized to update this booking.', 403);
  }

  const allowedNext = VALID_BOOKING_TRANSITIONS[booking.status] || [];
  if (!allowedNext.includes(status)) {
    throw new AppError(
      `Invalid booking state transition from ${booking.status} to ${status}.`,
      400
    );
  }

  // Enforce role-specific transition permissions
  if (['ACCEPTED', 'REJECTED', 'ACTIVE', 'COMPLETED'].includes(status) && !isOwner && !isAdmin) {
    throw new AppError(`Only the owner or admin can mark a booking as ${status}.`, 403);
  }
  if (status === 'CONFIRMED' && booking.paymentStatus !== 'PAID' && !isAdmin) {
    throw new AppError('Booking can only be confirmed after payment is verified.', 400);
  }
  if (status === 'CANCELLED' && !isRenter && !isOwner && !isAdmin) {
    throw new AppError('Unauthorized cancellation.', 403);
  }

  booking.status = status;
  if (isOwner && note) booking.ownerNote = note;
  if (isRenter && status === 'CANCELLED' && note) booking.cancellationReason = note;
  if (status === 'COMPLETED' && booking.depositStatus === 'HELD') {
    booking.depositStatus = 'RELEASED';
  }

  booking.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: note || `Status updated to ${status}`,
  });

  await booking.save();

  if (status === 'COMPLETED') {
    await Product.findByIdAndUpdate(booking.product._id, {
      $inc: { bookingsCount: 1 },
    });
  }

  // Emit appropriate notification
  const notifyTarget = isOwner ? booking.renter : booking.owner;
  const typeMap = {
    ACCEPTED: {
      type: 'BOOKING_ACCEPTED',
      title: 'Booking Accepted',
      msg: `Your booking for "${booking.product.title}" was accepted. Please complete payment to confirm.`,
    },
    REJECTED: {
      type: 'BOOKING_REJECTED',
      title: 'Booking Declined',
      msg: `Your booking request for "${booking.product.title}" was declined.`,
    },
    CANCELLED: {
      type: 'BOOKING_CANCELLED',
      title: 'Booking Cancelled',
      msg: `Booking ${booking.bookingCode} for "${booking.product.title}" was cancelled.`,
    },
    ACTIVE: {
      type: 'RENTAL_STARTED',
      title: 'Rental Started',
      msg: `Your rental for "${booking.product.title}" is now ACTIVE.`,
    },
    COMPLETED: {
      type: 'RENTAL_COMPLETED',
      title: 'Rental Completed',
      msg: `Rental "${booking.product.title}" is completed. You can now leave a review!`,
    },
  };

  if (typeMap[status]) {
    await createAndEmitNotification({
      recipient: notifyTarget,
      sender: req.user._id,
      type: typeMap[status].type,
      title: typeMap[status].title,
      message: typeMap[status].msg,
      link: `/bookings/${booking._id}`,
      relatedId: booking._id,
    });
  }

  const io = getSocketIO();
  if (io) {
    io.to(`user:${booking.renter.toString()}`).emit('booking:updated', {
      bookingId: booking._id,
      status: booking.status,
    });
    io.to(`user:${booking.owner.toString()}`).emit('booking:updated', {
      bookingId: booking._id,
      status: booking.status,
    });
  }

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: `BOOKING_${status}`,
    targetType: 'Booking',
    targetId: booking._id,
    details: { note },
  });

  res.json({ success: true, booking });
});
