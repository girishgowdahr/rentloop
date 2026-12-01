import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  PlusCircle,
  Wallet,
  CalendarCheck,
  Clock,
  Star,
  Edit3,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { formatDate, formatINR, FALLBACK_PRODUCT_IMAGE } from '../utils/formatters';

export const OwnerDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('bookings');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [blockProductId, setBlockProductId] = useState('');
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const { data: resData } = await api.get('/dashboard/owner');
      setData(resData);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleBookingAction = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      showToast(`Booking ${status.toLowerCase()}.`, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleAvailability = async (product) => {
    try {
      await api.put(`/products/${product._id}`, {
        isAvailable: !product.isAvailable,
      });
      showToast(
        `Listing "${product.title}" is now ${
          !product.isAvailable ? 'available' : 'paused'
        }.`,
        'success'
      );
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteListing = async (productId) => {
    try {
      await api.delete(`/products/${productId}`);
      showToast('Listing deleted.', 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBlockDates = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/products/${blockProductId}/block-dates`, {
        startDate: blockStart,
        endDate: blockEnd,
        reason: 'Owner manual block',
      });
      showToast('Dates blocked on calendar.', 'success');
      setBlockProductId('');
      setBlockStart('');
      setBlockEnd('');
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="h-64 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  const { stats, listings, bookings, recentReviews, charts } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Owner Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Manage your listings, incoming booking requests, and rental earnings, {user?.name}.
          </p>
        </div>
        <Link
          to="/listings/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-sm"
        >
          <PlusCircle className="w-4 h-4" /> Add New Listing
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Listings', value: stats.totalListings, icon: Package },
          { label: 'Active Listings', value: stats.activeListings, icon: CalendarCheck },
          { label: 'Pending Requests', value: stats.pendingRequests, icon: Clock },
          { label: 'Active Rentals', value: stats.activeRentals, icon: CalendarCheck },
          { label: 'Total Earnings', value: formatINR(stats.totalEarnings), icon: Wallet },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between"
          >
            <div>
              <p className="text-xs text-slate-500">{card.label}</p>
              <p className="font-display text-xl font-bold text-slate-900 mt-1">
                {card.value}
              </p>
            </div>
            <card.icon className="w-5 h-5 text-indigo-700" />
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-display font-bold text-base text-slate-900 mb-4">
            Listing Performance (Views vs Completed Bookings)
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.productPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="views" name="Views" fill="#312e81" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bookings" name="Bookings" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-display font-bold text-base text-slate-900 mb-4">
            Monthly Earnings (INR)
          </h2>
          {charts.monthlyEarnings.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              Earnings chart updates automatically as bookings are paid.
            </p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyEarnings}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar
                    dataKey="earnings"
                    name="Earnings (INR)"
                    fill="#059669"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'bookings', label: `Bookings & Requests (${bookings.length})` },
          { key: 'listings', label: `My Listings (${listings.length})` },
          { key: 'reviews', label: `Recent Reviews (${recentReviews.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              tab === t.key
                ? 'bg-indigo-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'bookings' && (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-indigo-700">
                    {b.bookingCode}
                  </span>
                  <BookingStatusBadge status={b.status} />
                  <span className="text-xs text-slate-500">
                    Payment: {b.paymentStatus}
                  </span>
                </div>
                <Link
                  to={`/bookings/${b._id}`}
                  className="font-display font-bold text-slate-900 hover:text-indigo-700 block"
                >
                  {b.product?.title}
                </Link>
                <p className="text-xs text-slate-500">
                  Renter: {b.renter?.name} · {formatDate(b.startDate)} →{' '}
                  {formatDate(b.endDate)} · Rental: {formatINR(b.rentalCost)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b._id, 'ACCEPTED')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b._id, 'REJECTED')}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      Reject
                    </button>
                  </>
                )}
                {b.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    onClick={() => handleBookingAction(b._id, 'ACTIVE')}
                    className="px-3.5 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold"
                  >
                    Start Rental
                  </button>
                )}
                {b.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() => handleBookingAction(b._id, 'COMPLETED')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Complete & Release Deposit
                  </button>
                )}
                <Link
                  to={`/bookings/${b._id}`}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'listings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {listings.map((p) => (
            <div
              key={p._id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex gap-4 items-center"
            >
              <img
                src={p.images?.[0]?.url || FALLBACK_PRODUCT_IMAGE}
                alt=""
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                }}
                className="w-24 h-20 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <Link
                  to={`/products/${p._id}`}
                  className="font-semibold text-sm text-slate-900 truncate block hover:text-indigo-700"
                >
                  {p.title}
                </Link>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatINR(p.dailyPrice)}/day · Status: {p.listingStatus}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(p)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700"
                  >
                    {p.isAvailable ? (
                      <ToggleRight className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-4 h-4 text-slate-400" />
                    )}
                    {p.isAvailable ? 'Available' : 'Paused'}
                  </button>
                  <Link
                    to={`/listings/${p._id}/edit`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setBlockProductId(p._id)}
                    className="text-xs font-semibold text-amber-700 hover:underline"
                  >
                    Block Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteListing(p._id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-3">
          {recentReviews.map((r) => (
            <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-sm text-slate-900">
                  {r.reviewer?.name} on {r.product?.title}
                </p>
                <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {r.rating}.0
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-1">{r.comment}</p>
            </div>
          ))}
        </div>
      )}

      {/* Block Dates Modal */}
      {blockProductId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleBlockDates}
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display font-bold text-lg text-slate-900">
              Block Unavailable Dates
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={blockStart}
                onChange={(e) => setBlockStart(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                required
                min={blockStart}
                value={blockEnd}
                onChange={(e) => setBlockEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockProductId('')}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-900 text-white text-sm font-semibold"
              >
                Save Block
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
