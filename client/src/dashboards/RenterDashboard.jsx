import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  Heart,
  CheckCircle2,
  CreditCard,
  AlertTriangle,
  ExternalLink,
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
import { ProductCard } from '../components/ProductCard';
import { EmptyState } from '../components/EmptyState';
import { formatDate, formatINR } from '../utils/formatters';

export const RenterDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('bookings');
  const [data, setData] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, wishRes, dispRes, payRes] = await Promise.all([
        api.get('/dashboard/renter'),
        api.get('/wishlist'),
        api.get('/disputes'),
        api.get('/payments'),
      ]);
      setData(dashRes.data);
      setWishlist(wishRes.data.wishlist || []);
      setDisputes(dispRes.data.disputes || []);
      setPayments(payRes.data.payments || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleToggleWishlist = async (productId) => {
    try {
      await api.post(`/wishlist/toggle/${productId}`);
      setWishlist((prev) => prev.filter((w) => w.product._id !== productId));
      showToast('Removed from wishlist', 'success');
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

  const { stats, bookings, spendingChart } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Renter Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Welcome back, {user?.name}. Track active rentals, wishlist, and payments.
          </p>
        </div>
        <Link
          to="/explore"
          className="px-4 py-2.5 rounded-xl bg-indigo-900 text-white text-sm font-semibold hover:bg-indigo-800"
        >
          Browse Rentals
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Rentals',
            value: stats.activeRentals,
            icon: CalendarClock,
            tone: 'text-emerald-700 bg-emerald-50',
          },
          {
            label: 'Pending / Accepted',
            value: stats.pendingBookings,
            icon: AlertTriangle,
            tone: 'text-amber-700 bg-amber-50',
          },
          {
            label: 'Completed Rentals',
            value: stats.completedBookings,
            icon: CheckCircle2,
            tone: 'text-indigo-700 bg-indigo-50',
          },
          {
            label: 'Total Spent (Test)',
            value: formatINR(stats.totalSpent),
            icon: CreditCard,
            tone: 'text-slate-800 bg-slate-100',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1">
                {card.value}
              </p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.tone}`}>
              <card.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Spending Chart */}
      {spendingChart?.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-display font-bold text-base text-slate-900 mb-4">
            Rental Activity & Spend (Database Records)
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendingChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="amount" name="Spend (INR)" fill="#312e81" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'bookings', label: `My Bookings (${bookings.length})` },
          { key: 'wishlist', label: `Wishlist (${wishlist.length})` },
          { key: 'payments', label: `Transactions (${payments.length})` },
          { key: 'disputes', label: `Disputes (${disputes.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              tab === t.key
                ? 'bg-indigo-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'bookings' && (
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Explore cameras, laptops, and outdoor gear to send your first rental request."
            />
          ) : (
            bookings.map((b) => (
              <div
                key={b._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-mono font-semibold text-indigo-700">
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
                    {formatDate(b.startDate)} → {formatDate(b.endDate)} · Owner:{' '}
                    {b.owner?.name}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold text-slate-900">{formatINR(b.totalAmount)}</p>
                    <p className="text-[11px] text-slate-500">
                      incl. {formatINR(b.securityDeposit)} deposit
                    </p>
                  </div>
                  <Link
                    to={`/bookings/${b._id}`}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1"
                  >
                    Manage <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div>
          {wishlist.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Your wishlist is empty"
              description="Tap the heart icon on any listing to save it for later."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {wishlist.map((w) => (
                <ProductCard
                  key={w._id}
                  product={w.product}
                  isWishlisted={true}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-medium">
                    {p.booking?.bookingCode || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{p.razorpayOrderId}</td>
                  <td className="px-4 py-3 text-xs">
                    {p.isSimulated ? 'Local Simulation' : 'Razorpay Test'}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{p.status}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatDate(p.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'disputes' && (
        <div className="space-y-3">
          {disputes.length === 0 ? (
            <EmptyState
              title="No disputes or reports"
              description="All your rentals have proceeded smoothly."
            />
          ) : (
            disputes.map((d) => (
              <div
                key={d._id}
                className="bg-white rounded-2xl border border-slate-200 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-700">
                    {d.disputeCode} · {d.reason}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    {d.status}
                  </span>
                </div>
                <p className="text-sm text-slate-700 mt-2">{d.description}</p>
                {d.resolutionNote && (
                  <p className="text-xs text-emerald-700 mt-2 font-medium">
                    Admin Note: {d.resolutionNote}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
