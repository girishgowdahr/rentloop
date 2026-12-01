import mongoose from 'mongoose';

export const BOOKING_STATES = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'CONFIRMED',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
  'DISPUTED',
];

export const ACTIVE_BLOCKING_STATES = [
  'PENDING',
  'ACCEPTED',
  'CONFIRMED',
  'ACTIVE',
  'DISPUTED',
];

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    renter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    totalDays: {
      type: Number,
      required: true,
      min: 1,
    },
    dailyPrice: {
      type: Number,
      required: true,
    },
    rentalCost: {
      type: Number,
      required: true,
    },
    securityDeposit: {
      type: Number,
      required: true,
      default: 0,
    },
    platformFee: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATES,
      default: 'PENDING',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PAID', 'REFUNDED', 'PARTIALLY_REFUNDED', 'FAILED'],
      default: 'UNPAID',
    },
    depositStatus: {
      type: String,
      enum: ['NOT_APPLICABLE', 'HELD', 'RELEASED', 'FORFEITED'],
      default: 'NOT_APPLICABLE',
    },
    renterNote: {
      type: String,
      maxlength: 500,
      default: '',
    },
    ownerNote: {
      type: String,
      maxlength: 500,
      default: '',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    statusHistory: [
      {
        status: { type: String, enum: BOOKING_STATES },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],
    renterReviewed: {
      type: Boolean,
      default: false,
    },
    ownerReviewed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ product: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renter: 1, createdAt: -1 });
bookingSchema.index({ owner: 1, createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
