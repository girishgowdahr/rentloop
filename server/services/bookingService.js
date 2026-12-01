import mongoose from 'mongoose';
import { Booking, ACTIVE_BLOCKING_STATES } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { isTransactionSupported } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  calculateRentalDays,
  datesOverlap,
  generateCode,
  normalizeUtcDay,
} from '../utils/dateUtils.js';

// In-memory per-product mutex lock for standalone MongoDB instances without replica-set transactions
const productLocks = new Map();

const acquireProductLock = async (productId) => {
  const key = String(productId);
  while (productLocks.has(key)) {
    await productLocks.get(key);
  }
  let release;
  const promise = new Promise((resolve) => {
    release = resolve;
  });
  productLocks.set(key, promise);
  return () => {
    productLocks.delete(key);
    release();
  };
};

export const checkProductAvailability = async ({
  productId,
  startDate,
  endDate,
  excludeBookingId = null,
  session = null,
}) => {
  const normStart = normalizeUtcDay(startDate);
  const normEnd = normalizeUtcDay(endDate);

  if (!normStart || !normEnd) {
    throw new AppError('Invalid start or end date provided.', 400);
  }

  if (normEnd < normStart) {
    throw new AppError('End date cannot be earlier than start date.', 400);
  }

  const today = normalizeUtcDay(new Date());
  if (normStart < today) {
    throw new AppError('Start date cannot be in the past.', 400);
  }

  const productQuery = Product.findById(productId);
  if (session) productQuery.session(session);
  const product = await productQuery;

  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  if (product.listingStatus !== 'approved') {
    throw new AppError('This listing is not currently approved for booking.', 400);
  }
  if (!product.isAvailable) {
    throw new AppError('Owner has temporarily paused availability for this item.', 400);
  }

  // Check owner-blocked unavailable ranges
  const blockedOverlap = (product.unavailableDates || []).find((range) =>
    datesOverlap(normStart, normEnd, range.startDate, range.endDate)
  );
  if (blockedOverlap) {
    return {
      available: false,
      reason: `Selected dates overlap with owner unavailability (${blockedOverlap.reason || 'Blocked'}).`,
      product,
      normStart,
      normEnd,
    };
  }

  // Check overlapping active bookings
  const conflictFilter = {
    product: product._id,
    status: { $in: ACTIVE_BLOCKING_STATES },
    startDate: { $lte: normEnd },
    endDate: { $gte: normStart },
  };
  if (excludeBookingId) {
    conflictFilter._id = { $ne: excludeBookingId };
  }

  const conflictQuery = Booking.findOne(conflictFilter).select(
    'bookingCode startDate endDate status'
  );
  if (session) conflictQuery.session(session);
  const conflictingBooking = await conflictQuery;

  if (conflictingBooking) {
    return {
      available: false,
      reason: `Selected dates are unavailable (conflicts with ${conflictingBooking.status} booking from ${conflictingBooking.startDate.toISOString().slice(0, 10)} to ${conflictingBooking.endDate.toISOString().slice(0, 10)}).`,
      product,
      normStart,
      normEnd,
      conflictingBooking,
    };
  }

  const totalDays = calculateRentalDays(normStart, normEnd);
  const rentalCost = totalDays * product.dailyPrice;
  const platformFee = Math.round(rentalCost * 0.05);
  const securityDeposit = product.securityDeposit || 0;
  const totalAmount = rentalCost + securityDeposit + platformFee;

  return {
    available: true,
    product,
    normStart,
    normEnd,
    totalDays,
    dailyPrice: product.dailyPrice,
    rentalCost,
    securityDeposit,
    platformFee,
    totalAmount,
  };
};

export const createBookingSafely = async ({
  productId,
  renterId,
  startDate,
  endDate,
  renterNote = '',
}) => {
  const releaseLock = await acquireProductLock(productId);
  let session = null;

  try {
    if (isTransactionSupported()) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    const availability = await checkProductAvailability({
      productId,
      startDate,
      endDate,
      session,
    });

    if (!availability.available) {
      throw new AppError(availability.reason, 409);
    }

    const { product, normStart, normEnd, totalDays, dailyPrice, rentalCost, securityDeposit, platformFee, totalAmount } =
      availability;

    if (String(product.owner) === String(renterId)) {
      throw new AppError('You cannot book your own rental listing.', 400);
    }

    const bookingDoc = {
      bookingCode: generateCode('RLB'),
      product: product._id,
      renter: renterId,
      owner: product.owner,
      startDate: normStart,
      endDate: normEnd,
      totalDays,
      dailyPrice,
      rentalCost,
      securityDeposit,
      platformFee,
      totalAmount,
      status: 'PENDING',
      paymentStatus: 'UNPAID',
      depositStatus: securityDeposit > 0 ? 'NOT_APPLICABLE' : 'NOT_APPLICABLE',
      renterNote,
      statusHistory: [
        {
          status: 'PENDING',
          changedBy: renterId,
          note: 'Booking request submitted',
        },
      ],
    };

    const [created] = await Booking.create([bookingDoc], session ? { session } : undefined);

    if (session) {
      await session.commitTransaction();
    }

    return { booking: created, product };
  } catch (err) {
    if (session) {
      try {
        await session.abortTransaction();
      } catch {
        // Ignore abort error
      }
    }
    throw err;
  } finally {
    if (session) session.endSession();
    releaseLock();
  }
};

export const VALID_BOOKING_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['ACTIVE', 'CANCELLED', 'DISPUTED'],
  ACTIVE: ['COMPLETED', 'DISPUTED'],
  DISPUTED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};
