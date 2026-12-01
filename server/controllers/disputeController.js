import { Dispute } from '../models/Dispute.js';
import { Booking } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { generateCode } from '../utils/dateUtils.js';
import { createAndEmitNotification } from '../services/notificationService.js';
import { logAudit } from '../utils/audit.js';

export const createDisputeOrReport = asyncHandler(async (req, res) => {
  const {
    bookingId,
    productId,
    againstUserId,
    reportType = 'BOOKING_DISPUTE',
    reason,
    description,
  } = req.body;

  if (!reason || !description) {
    throw new AppError('Reason and description are required.', 400);
  }

  let resolvedProductId = productId || null;
  let resolvedAgainstUser = againstUserId || null;

  if (reportType === 'BOOKING_DISPUTE') {
    if (!bookingId) {
      throw new AppError('bookingId is required for a booking dispute.', 400);
    }
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError('Booking not found.', 404);

    const isParticipant =
      String(booking.renter) === String(req.user._id) ||
      String(booking.owner) === String(req.user._id);
    if (!isParticipant) {
      throw new AppError('Only booking participants can raise a dispute.', 403);
    }

    resolvedProductId = booking.product;
    resolvedAgainstUser =
      String(booking.renter) === String(req.user._id)
        ? booking.owner
        : booking.renter;

    if (['CONFIRMED', 'ACTIVE', 'COMPLETED'].includes(booking.status)) {
      booking.status = 'DISPUTED';
      booking.statusHistory.push({
        status: 'DISPUTED',
        changedBy: req.user._id,
        note: `Dispute raised: ${reason}`,
      });
      await booking.save();
    }
  } else if (reportType === 'LISTING_REPORT' && productId) {
    const prod = await Product.findById(productId);
    if (!prod) throw new AppError('Product not found.', 404);
    resolvedAgainstUser = prod.owner;
  }

  // Flag suspicious activity on reported user if multiple reports exist
  if (resolvedAgainstUser) {
    const existingReports = await Dispute.countDocuments({
      againstUser: resolvedAgainstUser,
      status: { $in: ['OPEN', 'UNDER_REVIEW'] },
    });
    if (existingReports >= 1) {
      await User.findByIdAndUpdate(resolvedAgainstUser, {
        $push: {
          suspiciousActivityFlags: {
            reason: `Multiple open disputes/reports (${reason})`,
            severity: 'medium',
          },
        },
      });
    }
  }

  const dispute = await Dispute.create({
    disputeCode: generateCode('RLD'),
    booking: bookingId || undefined,
    product: resolvedProductId || undefined,
    reportType,
    raisedBy: req.user._id,
    againstUser: resolvedAgainstUser || undefined,
    reason,
    description,
  });

  if (resolvedAgainstUser) {
    await createAndEmitNotification({
      recipient: resolvedAgainstUser,
      sender: req.user._id,
      type: 'DISPUTE_UPDATE',
      title: 'New Dispute / Report Filed',
      message: `A ${reportType.toLowerCase().replace('_', ' ')} (${dispute.disputeCode}) was opened regarding ${reason}.`,
      link: '/dashboard',
      relatedId: dispute._id,
    });
  }

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'DISPUTE_CREATED',
    targetType: 'Dispute',
    targetId: dispute._id,
    details: { disputeCode: dispute.disputeCode, reportType, reason },
    severity: 'WARNING',
  });

  res.status(201).json({ success: true, dispute });
});

export const getMyDisputes = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ raisedBy: req.user._id }, { againstUser: req.user._id }] };

  const disputes = await Dispute.find(filter)
    .populate('booking', 'bookingCode status totalAmount securityDeposit')
    .populate('product', 'title images')
    .populate('raisedBy', 'name email role')
    .populate('againstUser', 'name email role')
    .populate('resolvedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, disputes });
});

export const resolveDispute = asyncHandler(async (req, res) => {
  const { status, resolutionNote } = req.body;
  const allowed = ['UNDER_REVIEW', 'RESOLVED_REFUND', 'RESOLVED_RELEASE', 'DISMISSED'];
  if (!allowed.includes(status)) {
    throw new AppError('Invalid dispute resolution status.', 400);
  }

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) throw new AppError('Dispute not found.', 404);

  dispute.status = status;
  dispute.resolutionNote = resolutionNote || '';
  if (status !== 'UNDER_REVIEW') {
    dispute.resolvedBy = req.user._id;
    dispute.resolvedAt = new Date();
  }
  await dispute.save();

  // Update linked booking and payment refund status when resolved
  if (dispute.booking && status !== 'UNDER_REVIEW') {
    const booking = await Booking.findById(dispute.booking);
    if (booking) {
      if (status === 'RESOLVED_REFUND') {
        booking.status = 'CANCELLED';
        booking.paymentStatus = 'REFUNDED';
        booking.depositStatus = 'RELEASED';
        await Payment.findOneAndUpdate(
          { booking: booking._id, status: 'SUCCESS' },
          {
            status: 'REFUNDED',
            refundAmount: booking.totalAmount,
            refundReason: resolutionNote || 'Dispute resolved in favor of renter',
            refundedAt: new Date(),
          }
        );
      } else if (status === 'RESOLVED_RELEASE' || status === 'DISMISSED') {
        booking.status = 'COMPLETED';
        booking.depositStatus =
          status === 'RESOLVED_RELEASE' ? 'FORFEITED' : 'RELEASED';
      }
      booking.statusHistory.push({
        status: booking.status,
        changedBy: req.user._id,
        note: `Dispute ${dispute.disputeCode} resolved: ${status}`,
      });
      await booking.save();
    }
  }

  for (const recipient of [dispute.raisedBy, dispute.againstUser].filter(Boolean)) {
    await createAndEmitNotification({
      recipient,
      sender: req.user._id,
      type: 'DISPUTE_UPDATE',
      title: `Dispute ${dispute.disputeCode} Updated`,
      message: `Admin updated status to ${status}. ${resolutionNote || ''}`,
      link: '/dashboard',
      relatedId: dispute._id,
    });
  }

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'DISPUTE_RESOLVED',
    targetType: 'Dispute',
    targetId: dispute._id,
    details: { status, resolutionNote },
  });

  res.json({ success: true, dispute });
});
