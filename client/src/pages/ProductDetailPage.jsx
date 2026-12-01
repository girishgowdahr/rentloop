import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Star,
  ShieldCheck,
  Calendar,
  MessageSquare,
  Heart,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Flag,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatINR,
  formatDate,
} from '../utils/formatters';
import { LocationMap } from '../components/LocationMap';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [bookedRanges, setBookedRanges] = useState([]);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isWishlisted, setIsWishlisted] = useState(false);

  // Booking form state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [renterNote, setRenterNote] = useState('');
  const [availabilityState, setAvailabilityState] = useState(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Report modal state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('MISLEADING_LISTING');
  const [reportDesc, setReportDesc] = useState('');

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      try {
        const [{ data }, revRes] = await Promise.all([
          api.get(`/products/${id}`),
          api.get(`/reviews/product/${id}`),
        ]);
        setProduct(data.product);
        setBookedRanges(data.bookedRanges || []);
        setRelated(data.relatedProducts || []);
        setReviews(revRes.data.reviews || []);
        setActiveImg(0);

        if (localStorage.getItem('rentloop_token')) {
          const wishRes = await api.get('/wishlist');
          const found = (wishRes.data.wishlist || []).some(
            (w) => String(w.product._id) === String(data.product._id)
          );
          setIsWishlisted(found);
        }
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [id, showToast]);

  // Backend availability check whenever startDate & endDate change
  useEffect(() => {
    if (!product || !startDate || !endDate) {
      setAvailabilityState(null);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingAvail(true);
      try {
        const { data } = await api.post('/bookings/check-availability', {
          productId: product._id,
          startDate,
          endDate,
        });
        setAvailabilityState(data);
      } catch (err) {
        setAvailabilityState({ available: false, reason: err.message });
      } finally {
        setCheckingAvail(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [product, startDate, endDate]);

  const handleRequestBooking = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please log in to request a rental booking.', 'info');
      navigate('/login');
      return;
    }
    if (!startDate || !endDate) {
      showToast('Please select both start and end dates.', 'error');
      return;
    }

    setSubmittingBooking(true);
    try {
      const { data } = await api.post('/bookings', {
        productId: product._id,
        startDate,
        endDate,
        renterNote,
      });
      showToast('Booking request sent to owner!', 'success');
      navigate(`/bookings/${data.booking._id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleStartChat = async () => {
    if (!isAuthenticated) {
      showToast('Please log in to chat with the owner.', 'info');
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post('/chat/conversations', {
        participantId: product.owner._id,
        productId: product._id,
      });
      navigate(`/messages?conversation=${data.conversation._id}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/wishlist/toggle/${product._id}`);
      setIsWishlisted(data.wishlisted);
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    try {
      await api.post('/disputes', {
        productId: product._id,
        reportType: 'LISTING_REPORT',
        reason: reportReason,
        description: reportDesc,
      });
      showToast('Listing report submitted for admin review.', 'success');
      setShowReportModal(false);
      setReportDesc('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900">Listing not found</h2>
        <Link to="/explore" className="text-indigo-700 text-sm font-semibold mt-3 inline-block">
          Back to Explore
        </Link>
      </div>
    );
  }

  const coords = product.pickupLocation?.coordinates?.coordinates;
  const mapCenter = coords?.length === 2 ? [coords[1], coords[0]] : [12.9716, 77.5946];
  const isOwnerSelf = user && String(user._id) === String(product.owner?._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Gallery + Details + Map + Reviews */}
        <div className="lg:col-span-2 space-y-8">
          {/* Gallery */}
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="aspect-[16/10] bg-slate-100 relative">
              <img
                src={product.images?.[activeImg]?.url || FALLBACK_PRODUCT_IMAGE}
                alt={product.title}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                }}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={handleWishlist}
                className={`absolute top-4 right-4 p-2.5 rounded-full shadow-md transition ${
                  isWishlisted ? 'bg-rose-500 text-white' : 'bg-white/95 text-slate-700'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
            {product.images?.length > 1 && (
              <div className="p-3 flex gap-3 overflow-x-auto bg-slate-50 border-t border-slate-100">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 ${
                      activeImg === idx ? 'border-indigo-700' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Overview */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-800">
                  {product.category?.name || product.categorySlug}
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                  {product.condition}
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                  Brand: {product.brand}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                {product.ratingAverage ? product.ratingAverage.toFixed(1) : 'New'}
                <span className="text-slate-400 font-normal">
                  ({product.ratingCount} reviews)
                </span>
              </div>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {product.title}
            </h1>

            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>

            {product.specifications?.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 mb-3">
                  Specifications
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {product.specifications.map((spec, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5"
                    >
                      <p className="text-xs text-slate-500">{spec.label}</p>
                      <p className="text-sm font-semibold text-slate-900">{spec.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {product.rules?.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 mb-2">
                  Owner Guidelines
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-600">
                  {product.rules.map((r, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Booked/Unavailable Calendar Windows */}
            <div>
              <h3 className="font-display font-bold text-base text-slate-900 mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-700" />
                Availability Calendar (Reserved Dates)
              </h3>
              {bookedRanges.length === 0 && (!product.unavailableDates || product.unavailableDates.length === 0) ? (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
                  All upcoming dates are currently open for booking!
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {bookedRanges.map((b) => (
                    <span
                      key={b._id}
                      className="text-xs px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-medium"
                    >
                      Reserved: {formatDate(b.startDate)} – {formatDate(b.endDate)} ({b.status})
                    </span>
                  ))}
                  {(product.unavailableDates || []).map((u, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-medium"
                    >
                      Blocked: {formatDate(u.startDate)} – {formatDate(u.endDate)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Pickup Location Map */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Pickup Location
                </h3>
                <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  {product.pickupLocation?.address}, {product.pickupLocation?.city},{' '}
                  {product.pickupLocation?.state}
                </p>
              </div>
            </div>
            <LocationMap products={[product]} center={mapCenter} zoom={13} height="260px" />
          </div>

          {/* Reviews */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">
              Verified Renter Reviews ({reviews.length})
            </h3>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No reviews yet. Complete a booking to leave the first review!
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev._id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900">
                        {rev.reviewer?.name || 'Verified Renter'}
                      </p>
                      <div className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {rev.rating}.0
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {formatDate(rev.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Sidebar: Booking Request + Owner Card */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm sticky top-20 space-y-5">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-3xl font-extrabold text-slate-900">
                  {formatINR(product.dailyPrice)}
                </span>
                <span className="text-sm text-slate-500"> / day</span>
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                Deposit {formatINR(product.securityDeposit)}
              </span>
            </div>

            {isOwnerSelf ? (
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 text-sm text-indigo-900">
                You own this listing. Manage bookings and availability from your{' '}
                <Link to="/dashboard/owner" className="font-bold underline">
                  Owner Dashboard
                </Link>
                .
              </div>
            ) : (
              <form onSubmit={handleRequestBooking} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      min={todayStr}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      min={startDate || todayStr}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                {/* Live Availability & Cost Summary */}
                {checkingAvail && (
                  <p className="text-xs text-slate-500">Checking live availability...</p>
                )}

                {availabilityState && !checkingAvail && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
                      availabilityState.available
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {availabilityState.available ? (
                      <>
                        <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                          <CheckCircle2 className="w-4 h-4" />
                          Dates Available ({availabilityState.pricing.totalDays} day(s))
                        </div>
                        <div className="space-y-1 pt-1 border-t border-emerald-200/70">
                          <div className="flex justify-between">
                            <span>
                              Rental ({availabilityState.pricing.totalDays} ×{' '}
                              {formatINR(availabilityState.pricing.dailyPrice)})
                            </span>
                            <span className="font-semibold">
                              {formatINR(availabilityState.pricing.rentalCost)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Platform Fee (5%)</span>
                            <span>{formatINR(availabilityState.pricing.platformFee)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Refundable Deposit</span>
                            <span>{formatINR(availabilityState.pricing.securityDeposit)}</span>
                          </div>
                          <div className="flex justify-between pt-1.5 border-t border-emerald-200 font-bold text-sm">
                            <span>Total Payable</span>
                            <span>{formatINR(availabilityState.pricing.totalAmount)}</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-start gap-2 font-medium">
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <span>{availabilityState.reason}</span>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Note to Owner (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={renterNote}
                    onChange={(e) => setRenterNote(e.target.value)}
                    placeholder="Share pickup time or intended use..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    submittingBooking ||
                    checkingAvail ||
                    (availabilityState && !availabilityState.available)
                  }
                  className="w-full py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-50 text-white font-semibold text-sm shadow-sm transition"
                >
                  {submittingBooking ? 'Submitting Request...' : 'Request Booking'}
                </button>
              </form>
            )}

            {/* Owner Info */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-900 text-white font-bold flex items-center justify-center">
                    {product.owner?.name?.charAt(0) || 'O'}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {product.owner?.name}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      {product.owner?.ratingAverage
                        ? `${product.owner.ratingAverage.toFixed(1)} rating`
                        : 'Verified Owner'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              </div>

              {!isOwnerSelf && (
                <button
                  type="button"
                  onClick={handleStartChat}
                  className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  <MessageSquare className="w-4 h-4 text-indigo-700" />
                  Chat with Owner
                </button>
              )}

              {isAuthenticated && !isOwnerSelf && (
                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="w-full text-xs text-slate-500 hover:text-rose-600 flex items-center justify-center gap-1 pt-1"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Report this listing
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related / Recommended Products */}
      {related.length > 0 && (
        <section className="pt-4 border-t border-slate-200">
          <h2 className="font-display text-xl font-bold text-slate-900 mb-5">
            Similar & Recommended Rentals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} showReason={true} />
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-display font-bold text-lg text-slate-900">
                Report Listing
              </h3>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="MISLEADING_LISTING">Misleading Listing</option>
                <option value="NOT_AS_DESCRIBED">Not As Described</option>
                <option value="SAFETY_CONCERN">Safety Concern</option>
                <option value="SUSPICIOUS_BEHAVIOR">Suspicious Pricing/Activity</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Details
              </label>
              <textarea
                rows={3}
                required
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                placeholder="Explain the issue for our trust & safety team..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
