import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  createGatewayOrder,
  verifyGatewaySignature,
} from '../services/paymentService.js';
import { createAndEmitNotification, getSocketIO } from '../services/notificationService.js';
import { logAudit } from '../utils/audit.js';

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  if (!bookingId) throw new AppError('bookingId is required.', 400);

  const booking = await Booking.findById(bookingId).populate('product', 'title');
  if (!booking) throw new AppError('Booking not found.', 404);

  if (String(booking.renter) !== String(req.user._id)) {
    throw new AppError('Only the booking renter can initiate payment.', 403);
  }

  if (booking.status !== 'ACCEPTED') {
    throw new AppError(
      `Payment can only be initiated for ACCEPTED bookings (current status: ${booking.status}).`,
      400
    );
  }

  if (booking.paymentStatus === 'PAID') {
    throw new AppError('This booking has already been paid for.', 400);
  }

  const gatewayOrder = await createGatewayOrder({
    amountInINR: booking.totalAmount,
    receipt: booking.bookingCode,
    notes: {
      bookingId: String(booking._id),
      renterId: String(booking.renter),
      ownerId: String(booking.owner),
    },
  });

  const payment = await Payment.create({
    booking: booking._id,
    renter: booking.renter,
    owner: booking.owner,
    amount: booking.totalAmount,
    rentalAmount: booking.rentalCost,
    depositAmount: booking.securityDeposit,
    platformFee: booking.platformFee,
    currency: 'INR',
    provider: gatewayOrder.provider,
    isSimulated: gatewayOrder.isSimulated,
    razorpayOrderId: gatewayOrder.orderId,
    status: 'CREATED',
    metadata: {
      bookingCode: booking.bookingCode,
      productTitle: booking.product?.title,
    },
  });

  res.status(201).json({
    success: true,
    paymentId: payment._id,
    order: gatewayOrder,
    breakdown: {
      rentalCost: booking.rentalCost,
      securityDeposit: booking.securityDeposit,
      platformFee: booking.platformFee,
      totalAmount: booking.totalAmount,
    },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    paymentRecordId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    simulateFailure = false,
  } = req.body;

  const payment = await Payment.findOne(
    paymentRecordId
      ? { _id: paymentRecordId }
      : { razorpayOrderId: razorpay_order_id }
  );

  if (!payment) throw new AppError('Payment record not found.', 404);

  if (String(payment.renter) !== String(req.user._id)) {
    throw new AppError('Not authorized to verify this payment.', 403);
  }

  if (simulateFailure) {
    payment.status = 'FAILED';
    await payment.save();
    await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'FAILED' });
    throw new AppError('Payment failed or was declined in test gateway.', 402);
  }

  const isValid = verifyGatewaySignature({
    provider: payment.provider,
    orderId: razorpay_order_id || payment.razorpayOrderId,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isValid) {
    payment.status = 'FAILED';
    await payment.save();
    throw new AppError('Payment signature verification failed.', 400);
  }

  payment.status = 'SUCCESS';
  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature || 'simulated_signature';
  await payment.save();

  const booking = await Booking.findById(payment.booking).populate('product', 'title');
  if (booking) {
    booking.paymentStatus = 'PAID';
    booking.status = 'CONFIRMED';
    booking.depositStatus = booking.securityDeposit > 0 ? 'HELD' : 'NOT_APPLICABLE';
    booking.statusHistory.push({
      status: 'CONFIRMED',
      changedBy: req.user._id,
      note: payment.isSimulated
        ? 'Confirmed via Local Test Simulation Payment'
        : 'Confirmed via Razorpay Test Mode Payment',
    });
    await booking.save();

    await createAndEmitNotification({
      recipient: booking.owner,
      sender: req.user._id,
      type: 'PAYMENT_SUCCESS',
      title: 'Payment Received & Booking Confirmed',
      message: `${req.user.name} completed payment (${payment.isSimulated ? 'Simulated Test' : 'Razorpay Test'}) for "${booking.product?.title}".`,
      link: `/bookings/${booking._id}`,
      relatedId: booking._id,
    });

    await createAndEmitNotification({
      recipient: booking.renter,
      type: 'PAYMENT_SUCCESS',
      title: 'Payment Successful',
      message: `Your payment of INR ${payment.amount} for "${booking.product?.title}" is confirmed.`,
      link: `/bookings/${booking._id}`,
      relatedId: booking._id,
    });

    const io = getSocketIO();
    if (io) {
      io.to(`user:${booking.owner.toString()}`).emit('booking:updated', {
        bookingId: booking._id,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
      });
    }
  }

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PAYMENT_VERIFIED',
    targetType: 'Payment',
    targetId: payment._id,
    details: {
      amount: payment.amount,
      provider: payment.provider,
      isSimulated: payment.isSimulated,
    },
  });

  res.json({
    success: true,
    message: payment.isSimulated
      ? 'Payment verified (Local Development Simulation Mode).'
      : 'Payment verified (Razorpay Test Mode).',
    payment,
    booking,
  });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'owner'
      ? { $or: [{ owner: req.user._id }, { renter: req.user._id }] }
      : { renter: req.user._id };

  const payments = await Payment.find(filter)
    .populate({
      path: 'booking',
      select: 'bookingCode startDate endDate status product',
      populate: { path: 'product', select: 'title images' },
    })
    .populate('renter', 'name email')
    .populate('owner', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, payments });
});
