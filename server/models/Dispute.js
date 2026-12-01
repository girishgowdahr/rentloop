import mongoose from 'mongoose';

const disputeSchema = new mongoose.Schema(
  {
    disputeCode: {
      type: String,
      unique: true,
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    reportType: {
      type: String,
      enum: ['BOOKING_DISPUTE', 'LISTING_REPORT', 'USER_REPORT'],
      default: 'BOOKING_DISPUTE',
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reason: {
      type: String,
      enum: [
        'DAMAGE',
        'NOT_AS_DESCRIBED',
        'LATE_RETURN',
        'NO_SHOW',
        'DEPOSIT_ISSUE',
        'SAFETY_CONCERN',
        'MISLEADING_LISTING',
        'SUSPICIOUS_BEHAVIOR',
        'OTHER',
      ],
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: 2000,
    },
    evidenceUrls: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['OPEN', 'UNDER_REVIEW', 'RESOLVED_REFUND', 'RESOLVED_RELEASE', 'DISMISSED'],
      default: 'OPEN',
      index: true,
    },
    resolutionNote: {
      type: String,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: Date,
  },
  { timestamps: true }
);

export const Dispute = mongoose.model('Dispute', disputeSchema);
