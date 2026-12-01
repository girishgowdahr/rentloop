import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  MessageSquare,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Star,
  ShieldCheck,
  Clock,
  ArrowLeft,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatDate,
  formatDateTime,
  formatINR,
} from '../utils/formatters';

export const BookingDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Payment Simulation Modal
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [paymentRecordId, setPaymentRecordId] = useState(null);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  // Dispute modal state
  const [showDispute, setShowDispute] = useState(false);
  const [disputeReason, setDisputeReason] = useState('NOT_AS_DESCRIBED');
  const [disputeDesc, setDisputeDesc] = useState('');

  const fetchBooking = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  const handleStatusChange = async (newStatus, note = '') => {
    setActionLoading(true);
    try {
      await api.patch(`/bookings/${id}/status`, { status: newStatus, note });
      showToast(`Booking marked as ${newStatus}.`, 'success');
      fetchBooking();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleInitiatePayment = async () => {
    setActionLoading(true);
    try {
      const { data } = await api.post('/payments/create-order', { bookingId: id });
      setPaymentRecordId(data.paymentId);
      setPaymentOrder(data.order);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyPayment = async (simulateFailure = false) => {
    setActionLoading(true);
    try {
      const payload = {
        paymentRecordId,
        razorpay_order_id: paymentOrder.orderId,
        razorpay_payment_id: `sim_pay_${Date.now()}`,
        razorpay_signature: 'simulated_signature',
        simulateFailure,
      };
      const { data } = await api.post('/payments/verify', payload);
      showToast(data.message, 'success');
      setPaymentOrder(null);
      fetchBooking();
    } catch (err) {
      showToast(err.message, 'error');
      setPaymentOrder(null);
      fetchBooking();
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenChat = async () => {
    const otherId =
      String(user._id) === String(booking.renter._id)
        ? booking.owner._id
        : booking.renter._id;
    try {
      const { data } = await api.post('/chat/conversations', {
        participantId: otherId,
        productId: booking.product._id,
        bookingId: booking._id,
      });
      navigate(`/messages?conversation=${data.conversation._id}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post('/reviews', {
        bookingId: booking._id,
        rating: Number(rating),
        comment,
      });
      showToast('Thank you! Your review has been published.', 'success');
      setComment('');
      fetchBooking();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRaiseDispute = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post('/disputes', {
        bookingId: booking._id,
        reportType: 'BOOKING_DISPUTE',
        reason: disputeReason,
        description: disputeDesc,
      });
      showToast('Dispute filed and escalated to RentLoop Admin.', 'success');
      setShowDispute(false);
      setDisputeDesc('');
      fetchBooking();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="h-72 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!booking) return null;

  const isOwner = String(user?._id) === String(booking.owner?._id);
  const isRenter = String(user?._id) === String(booking.renter?._id);
  const alreadyReviewed = isRenter ? booking.renterReviewed : booking.ownerReviewed;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="text-xs font-semibold text-indigo-700">
              BOOKING #{booking.bookingCode}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
              {booking.product?.title}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <BookingStatusBadge status={booking.status} />
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                booking.paymentStatus === 'PAID'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              Payment: {booking.paymentStatus}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          <div className="flex gap-4 md:col-span-2">
            <img
              src={booking.product?.images?.[0]?.url || FALLBACK_PRODUCT_IMAGE}
              alt=""
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
              }}
              className="w-28 h-24 rounded-2xl object-cover shrink-0 border border-slate-200"
            />
            <div className="space-y-1.5 text-sm">
              <p className="text-slate-600">
                <span className="font-semibold text-slate-900">Rental Window:</span>{' '}
                {formatDate(booking.startDate)} → {formatDate(booking.endDate)} (
                {booking.totalDays} day(s))
              </p>
              <p className="text-slate-600">
                <span className="font-semibold text-slate-900">Owner:</span>{' '}
                {booking.owner?.name} ({booking.owner?.email})
              </p>
              <p className="text-slate-600">
                <span className="font-semibold text-slate-900">Renter:</span>{' '}
                {booking.renter?.name} ({booking.renter?.email})
              </p>
              <p className="text-slate-600">
                <span className="font-semibold text-slate-900">Deposit Status:</span>{' '}
                {booking.depositStatus}
              </p>
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Rental Cost</span>
              <span>{formatINR(booking.rentalCost)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Platform Fee</span>
              <span>{formatINR(booking.platformFee)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Security Deposit</span>
              <span>{formatINR(booking.securityDeposit)}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-200 text-base">
              <span>Total</span>
              <span>{formatINR(booking.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleOpenChat}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-800"
          >
            <MessageSquare className="w-4 h-4 text-indigo-700" />
            Message {isOwner ? 'Renter' : 'Owner'}
          </button>

          {/* Owner Actions */}
          {isOwner && booking.status === 'PENDING' && (
            <>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleStatusChange('ACCEPTED', 'Owner approved booking')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" /> Accept Request
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleStatusChange('REJECTED', 'Declined by owner')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold"
              >
                <XCircle className="w-4 h-4" /> Decline
              </button>
            </>
          )}

          {isOwner && booking.status === 'CONFIRMED' && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => handleStatusChange('ACTIVE', 'Item handed over to renter')}
              className="px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold"
            >
              Mark Handed Over (Start Rental)
            </button>
          )}

          {isOwner && booking.status === 'ACTIVE' && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() =>
                handleStatusChange('COMPLETED', 'Item returned safely, deposit released')
              }
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
            >
              Complete Rental & Release Deposit
            </button>
          )}

          {/* Renter Pay Button */}
          {isRenter && booking.status === 'ACCEPTED' && booking.paymentStatus !== 'PAID' && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={handleInitiatePayment}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-sm"
            >
              <CreditCard className="w-4 h-4" />
              Pay {formatINR(booking.totalAmount)} (Test Mode)
            </button>
          )}

          {/* Cancel Button */}
          {(isRenter || isOwner) &&
            ['PENDING', 'ACCEPTED', 'CONFIRMED'].includes(booking.status) && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleStatusChange('CANCELLED', 'Cancelled by participant')}
                className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-sm font-semibold"
              >
                Cancel Booking
              </button>
            )}

          {/* Dispute Button */}
          {(isRenter || isOwner) &&
            ['CONFIRMED', 'ACTIVE', 'COMPLETED'].includes(booking.status) && (
              <button
                type="button"
                onClick={() => setShowDispute(true)}
                className="ml-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-sm font-semibold hover:bg-amber-100"
              >
                <AlertTriangle className="w-4 h-4" /> Raise Dispute
              </button>
            )}
        </div>
      </div>

      {/* Review Form for Completed Rentals */}
      {booking.status === 'COMPLETED' && (isRenter || isOwner) && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <h2 className="font-display font-bold text-lg text-slate-900 mb-3">
            Mutual Trust Review
          </h2>
          {alreadyReviewed ? (
            <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
              You have already submitted your review for this completed rental.
            </p>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-4 max-w-xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rating (1–5 Stars)
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`p-2 rounded-xl border ${
                        rating >= star
                          ? 'bg-amber-50 border-amber-300 text-amber-600'
                          : 'bg-white border-slate-200 text-slate-400'
                      }`}
                    >
                      <Star className={`w-5 h-5 ${rating >= star ? 'fill-amber-500' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Review Comment
                </label>
                <textarea
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={`Share your experience with ${
                    isRenter ? booking.owner?.name : booking.renter?.name
                  }...`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-sm font-semibold"
              >
                Submit Review
              </button>
            </form>
          )}
        </div>
      )}

      {/* Status Timeline */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
        <h2 className="font-display font-bold text-lg text-slate-900 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-indigo-700" />
          Booking Audit Timeline
        </h2>
        <div className="space-y-3">
          {(booking.statusHistory || []).map((entry, idx) => (
            <div key={idx} className="flex items-start gap-3 text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
              <div>
                <p className="font-semibold text-slate-900">
                  {entry.status}{' '}
                  <span className="font-normal text-slate-500">
                    · {formatDateTime(entry.changedAt)}
                  </span>
                </p>
                {entry.note && <p className="text-xs text-slate-600">{entry.note}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Modal (Razorpay Test / Local Simulation Mode) */}
      {paymentOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-900">
                Complete Rental Payment
              </h3>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
                {paymentOrder.isSimulated ? 'LOCAL SIMULATION' : 'RAZORPAY TEST MODE'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-600">Order Reference</span>
                <span className="font-mono text-xs">{paymentOrder.orderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Rental + Fee</span>
                <span>{formatINR(booking.rentalCost + booking.platformFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Escrow Security Deposit</span>
                <span>{formatINR(booking.securityDeposit)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Amount</span>
                <span>{formatINR(booking.totalAmount)}</span>
              </div>
            </div>

            <p className="text-xs text-slate-500 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              {paymentOrder.isSimulated
                ? 'Razorpay API keys are not configured, so RentLoop is running in clearly labeled Local Development Simulation Mode. No real money is charged.'
                : 'Connected to Razorpay Test Gateway.'}
            </p>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleVerifyPayment(false)}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm"
              >
                Simulate Payment Success & Confirm Booking
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleVerifyPayment(true)}
                className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold text-xs"
              >
                Simulate Payment Failure (Test Error State)
              </button>
              <button
                type="button"
                onClick={() => setPaymentOrder(null)}
                className="w-full py-2 text-xs text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {showDispute && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRaiseDispute}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display font-bold text-lg text-slate-900">
              Raise a Booking Dispute
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Issue Category
              </label>
              <select
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="DAMAGE">Equipment Damage</option>
                <option value="NOT_AS_DESCRIBED">Not As Described</option>
                <option value="LATE_RETURN">Late Return</option>
                <option value="NO_SHOW">No Show at Pickup</option>
                <option value="DEPOSIT_ISSUE">Security Deposit Issue</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                required
                value={disputeDesc}
                onChange={(e) => setDisputeDesc(e.target.value)}
                placeholder="Describe what happened so an admin can mediate..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDispute(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold"
              >
                Submit Dispute
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
