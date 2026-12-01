import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Package,
  CalendarCheck,
  CreditCard,
  ShieldAlert,
  FileText,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { formatDateTime, formatINR } from '../utils/formatters';

export const AdminDashboard = () => {
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [payments, setPayments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAllAdminData = useCallback(async () => {
    try {
      const [ov, us, li, bk, ca, di, pa, au] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/listings'),
        api.get('/admin/bookings'),
        api.get('/categories?all=true'),
        api.get('/disputes'),
        api.get('/admin/payments'),
        api.get('/admin/audit-logs'),
      ]);
      setOverview(ov.data);
      setUsers(us.data.users || []);
      setListings(li.data.products || []);
      setBookings(bk.data.bookings || []);
      setCategories(ca.data.categories || []);
      setDisputes(di.data.disputes || []);
      setPayments(pa.data.payments || []);
      setAuditLogs(au.data.logs || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleToggleSuspend = async (userId) => {
    try {
      await api.patch(`/admin/users/${userId}/toggle-suspension`);
      showToast('User status updated.', 'success');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleModerateListing = async (productId, payload) => {
    try {
      await api.patch(`/admin/listings/${productId}/moderate`, payload);
      showToast('Listing moderation updated.', 'success');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await api.post('/categories', { name: newCategoryName.trim() });
      setNewCategoryName('');
      showToast('Category added.', 'success');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResolveDispute = async (disputeId, status) => {
    try {
      await api.patch(`/disputes/${disputeId}/resolve`, {
        status,
        resolutionNote: `Resolved as ${status} by Admin`,
      });
      showToast(`Dispute updated to ${status}.`, 'success');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading || !overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="h-72 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  const { metrics, charts, suspiciousUsers } = overview;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Platform Administration & Analytics
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Live database metrics, listing moderation, dispute resolution, and audit logs.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Users (Owners / Renters)',
            value: `${metrics.totalUsers} (${metrics.totalOwners} / ${metrics.totalRenters})`,
            icon: Users,
          },
          { label: 'Total Products', value: metrics.totalProducts, icon: Package },
          {
            label: 'Bookings (Pending / Completed)',
            value: `${metrics.totalBookings} (${metrics.pendingBookings} / ${metrics.completedRentals})`,
            icon: CalendarCheck,
          },
          {
            label: 'Test-Mode Payment Volume',
            value: formatINR(metrics.testTransactionValue),
            icon: CreditCard,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs text-slate-500">{kpi.label}</p>
              <p className="font-display text-xl font-bold text-slate-900 mt-1">
                {kpi.value}
              </p>
            </div>
            <kpi.icon className="w-5 h-5 text-indigo-700 shrink-0" />
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'overview', label: 'Analytics & Charts' },
          { key: 'users', label: `Users (${users.length})` },
          { key: 'listings', label: `Moderation (${listings.length})` },
          { key: 'disputes', label: `Disputes (${disputes.length})` },
          { key: 'bookings', label: `Bookings (${bookings.length})` },
          { key: 'categories', label: `Categories (${categories.length})` },
          { key: 'payments', label: `Payments (${payments.length})` },
          { key: 'audit', label: `Audit Logs (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              tab === t.key
                ? 'bg-indigo-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="font-display font-bold text-base text-slate-900 mb-4">
                Popular Categories
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.popularCategories}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="listings" name="Listings" fill="#312e81" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="bookings" name="Bookings" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="font-display font-bold text-base text-slate-900 mb-4">
                Monthly Booking Trends & User Growth
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.monthlyBookingTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="bookings"
                      name="Bookings"
                      stroke="#312e81"
                      strokeWidth={2.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {suspiciousUsers?.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
              <h3 className="font-semibold text-sm text-amber-900 flex items-center gap-2 mb-2">
                <ShieldAlert className="w-4 h-4" />
                Suspicious Activity Indicators ({suspiciousUsers.length})
              </h3>
              <div className="space-y-1 text-xs text-amber-900">
                {suspiciousUsers.map((su) => (
                  <p key={su._id}>
                    {su.name} ({su.email}) — {su.suspiciousActivityFlags.length} flag(s)
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 uppercase text-xs font-semibold">{u.role}</td>
                  <td className="px-4 py-3 text-xs">
                    {u.isSuspended ? (
                      <span className="text-rose-600 font-semibold">Suspended</span>
                    ) : (
                      <span className="text-emerald-700 font-semibold">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleToggleSuspend(u._id)}
                        className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                      >
                        {u.isSuspended ? 'Reinstate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'listings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listings.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-medium">{p.title}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{p.owner?.name}</td>
                  <td className="px-4 py-3">{formatINR(p.dailyPrice)}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{p.listingStatus}</td>
                  <td className="px-4 py-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleModerateListing(p._id, { listingStatus: 'approved' })}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateListing(p._id, { listingStatus: 'suspended' })}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 text-xs font-semibold"
                    >
                      Suspend
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateListing(p._id, { isFeatured: !p.isFeatured })}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
                    >
                      {p.isFeatured ? 'Unfeature' : 'Feature'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'disputes' && (
        <div className="space-y-3">
          {disputes.map((d) => (
            <div
              key={d._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row justify-between gap-4"
            >
              <div>
                <p className="font-mono text-xs font-bold text-indigo-700">
                  {d.disputeCode} · {d.reportType} · {d.reason}
                </p>
                <p className="text-sm text-slate-800 mt-1">{d.description}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Raised by: {d.raisedBy?.name} · Status: <strong>{d.status}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleResolveDispute(d._id, 'RESOLVED_REFUND')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Refund Renter
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveDispute(d._id, 'RESOLVED_RELEASE')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold"
                >
                  Release to Owner
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveDispute(d._id, 'DISMISSED')}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Renter</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="px-4 py-3 font-mono text-xs">{b.bookingCode}</td>
                  <td className="px-4 py-3">{b.product?.title}</td>
                  <td className="px-4 py-3 text-xs">{b.renter?.name}</td>
                  <td className="px-4 py-3 text-xs">{b.owner?.name}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(b.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <BookingStatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'categories' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateCategory} className="flex gap-2 max-w-md">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-900 text-white text-sm font-semibold flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((c) => (
              <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-4">
                <p className="font-semibold text-sm text-slate-900">{c.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  /{c.slug} · {c.productCount || 0} products
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Renter</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-mono text-xs">{p.razorpayOrderId}</td>
                  <td className="px-4 py-3 text-xs">{p.renter?.name}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3 text-xs">
                    {p.isSimulated ? 'Local Simulation' : 'Razorpay Test'}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {auditLogs.map((log) => (
            <div key={log._id} className="p-4 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-indigo-700 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">
                    {log.action} · {log.targetType}
                  </p>
                  <p className="text-slate-500">
                    Actor: {log.actor?.name || 'System'} ({log.actorRole})
                  </p>
                </div>
              </div>
              <span className="text-slate-400">{formatDateTime(log.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
