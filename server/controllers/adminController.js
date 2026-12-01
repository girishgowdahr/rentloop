import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Category } from '../models/Category.js';
import { Dispute } from '../models/Dispute.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logAudit } from '../utils/audit.js';

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalOwners,
    totalRenters,
    totalProducts,
    totalBookings,
    pendingBookings,
    completedRentals,
    cancelledBookings,
    disputedBookings,
    openDisputes,
    paymentsAgg,
    popularCategories,
    monthlyBookingTrends,
    userGrowth,
    recentActivity,
    suspiciousUsers,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'owner' }),
    User.countDocuments({ role: 'renter' }),
    Product.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'PENDING' }),
    Booking.countDocuments({ status: 'COMPLETED' }),
    Booking.countDocuments({ status: 'CANCELLED' }),
    Booking.countDocuments({ status: 'DISPUTED' }),
    Dispute.countDocuments({ status: { $in: ['OPEN', 'UNDER_REVIEW'] } }),
    Payment.aggregate([
      { $match: { status: 'SUCCESS' } },
      {
        $group: {
          _id: null,
          totalVolume: { $sum: '$amount' },
          totalCount: { $sum: 1 },
        },
      },
    ]),
    Product.aggregate([
      { $match: { listingStatus: 'approved' } },
      {
        $group: {
          _id: '$categorySlug',
          listings: { $sum: 1 },
          bookings: { $sum: '$bookingsCount' },
        },
      },
      { $sort: { listings: -1 } },
      { $limit: 8 },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          bookings: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    User.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          users: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    AuditLog.find()
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    User.find({ 'suspiciousActivityFlags.0': { $exists: true } })
      .select('name email role suspiciousActivityFlags isSuspended')
      .lean(),
  ]);

  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  res.json({
    success: true,
    metrics: {
      totalUsers,
      totalOwners,
      totalRenters,
      totalProducts,
      totalBookings,
      pendingBookings,
      completedRentals,
      cancelledBookings,
      disputedBookings,
      openDisputes,
      testTransactionValue: paymentsAgg[0]?.totalVolume || 0,
      testTransactionCount: paymentsAgg[0]?.totalCount || 0,
    },
    charts: {
      popularCategories: popularCategories.map((c) => ({
        category: c._id,
        listings: c.listings,
        bookings: c.bookings,
      })),
      monthlyBookingTrends: monthlyBookingTrends.map((m) => ({
        month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
        bookings: m.bookings,
        revenue: m.revenue,
      })),
      userGrowth: userGrowth.map((u) => ({
        month: `${monthNames[u._id.month - 1]} ${u._id.year}`,
        users: u.users,
      })),
    },
    recentActivity,
    suspiciousUsers,
  });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const { role, q } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (q) {
    filter.$or = [
      { name: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') },
    ];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, users });
});

export const toggleUserSuspension = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role === 'admin') {
    throw new AppError('Cannot suspend an administrator account.', 400);
  }

  user.isSuspended = !user.isSuspended;
  await user.save({ validateBeforeSave: false });

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: user.isSuspended ? 'USER_SUSPENDED' : 'USER_REINSTATED',
    targetType: 'User',
    targetId: user._id,
    severity: user.isSuspended ? 'WARNING' : 'INFO',
  });

  res.json({ success: true, user });
});

export const getAllListingsAdmin = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.listingStatus = status;

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .populate('owner', 'name email ratingAverage')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, products });
});

export const moderateListing = asyncHandler(async (req, res) => {
  const { listingStatus, isFeatured } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  if (listingStatus) {
    if (!['pending', 'approved', 'rejected', 'suspended'].includes(listingStatus)) {
      throw new AppError('Invalid listing status.', 400);
    }
    product.listingStatus = listingStatus;
  }
  if (isFeatured !== undefined) {
    product.isFeatured = Boolean(isFeatured);
  }

  await product.save();

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_MODERATED',
    targetType: 'Product',
    targetId: product._id,
    details: { listingStatus: product.listingStatus, isFeatured: product.isFeatured },
  });

  res.json({ success: true, product });
});

export const getAllBookingsAdmin = asyncHandler(async (_req, res) => {
  const bookings = await Booking.find()
    .populate('product', 'title dailyPrice')
    .populate('renter', 'name email')
    .populate('owner', 'name email')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, bookings });
});

export const getAllPaymentsAdmin = asyncHandler(async (_req, res) => {
  const payments = await Payment.find()
    .populate('booking', 'bookingCode status')
    .populate('renter', 'name email')
    .populate('owner', 'name email')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, payments });
});

export const getAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find()
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, logs });
});
