import { Booking } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { Payment } from '../models/Payment.js';
import { Wishlist } from '../models/Wishlist.js';
import { Review } from '../models/Review.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const getRenterDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [bookings, wishlistCount, unreadNotifications, payments] = await Promise.all([
    Booking.find({ renter: userId })
      .populate('product', 'title slug images dailyPrice securityDeposit pickupLocation')
      .populate('owner', 'name avatar ratingAverage')
      .sort({ createdAt: -1 })
      .lean(),
    Wishlist.countDocuments({ user: userId }),
    Notification.countDocuments({ recipient: userId, isRead: false }),
    Payment.find({ renter: userId, status: 'SUCCESS' }).lean(),
  ]);

  const activeRentals = bookings.filter((b) => ['CONFIRMED', 'ACTIVE'].includes(b.status));
  const pendingBookings = bookings.filter((b) => ['PENDING', 'ACCEPTED'].includes(b.status));
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED');
  const totalSpent = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

  // Build monthly spend chart from real bookings
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = new Map();
  bookings.forEach((b) => {
    const d = new Date(b.createdAt);
    const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    const entry = monthlyMap.get(label) || { month: label, bookings: 0, amount: 0 };
    entry.bookings += 1;
    if (b.paymentStatus === 'PAID') entry.amount += b.totalAmount;
    monthlyMap.set(label, entry);
  });

  res.json({
    success: true,
    stats: {
      activeRentals: activeRentals.length,
      pendingBookings: pendingBookings.length,
      completedBookings: completedBookings.length,
      totalBookings: bookings.length,
      wishlistCount,
      unreadNotifications,
      totalSpent,
    },
    bookings,
    spendingChart: Array.from(monthlyMap.values()),
  });
});

export const getOwnerDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [listings, bookings, payments, recentReviews] = await Promise.all([
    Product.find({ owner: userId })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean(),
    Booking.find({ owner: userId })
      .populate('product', 'title images dailyPrice')
      .populate('renter', 'name avatar email ratingAverage')
      .sort({ createdAt: -1 })
      .lean(),
    Payment.find({ owner: userId, status: 'SUCCESS' }).lean(),
    Review.find({ reviewee: userId })
      .populate('reviewer', 'name avatar')
      .populate('product', 'title')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const activeListings = listings.filter(
    (p) => p.isAvailable && p.listingStatus === 'approved'
  );
  const pendingRequests = bookings.filter((b) => b.status === 'PENDING');
  const activeRentals = bookings.filter((b) => ['CONFIRMED', 'ACTIVE'].includes(b.status));
  const totalEarnings = payments.reduce((sum, p) => sum + (p.rentalAmount || 0), 0);

  // Listing performance chart
  const productPerformance = listings.slice(0, 6).map((p) => ({
    name: p.title.length > 18 ? `${p.title.slice(0, 18)}…` : p.title,
    views: p.viewsCount || 0,
    bookings: p.bookingsCount || 0,
    rating: p.ratingAverage || 0,
  }));

  // Monthly earnings chart from real payments
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const earningsMap = new Map();
  payments.forEach((p) => {
    const d = new Date(p.createdAt);
    const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    const entry = earningsMap.get(label) || { month: label, earnings: 0, rentals: 0 };
    entry.earnings += p.rentalAmount || 0;
    entry.rentals += 1;
    earningsMap.set(label, entry);
  });

  res.json({
    success: true,
    stats: {
      totalListings: listings.length,
      activeListings: activeListings.length,
      pendingRequests: pendingRequests.length,
      activeRentals: activeRentals.length,
      totalEarnings,
      totalBookings: bookings.length,
    },
    listings,
    bookings,
    recentReviews,
    charts: {
      productPerformance,
      monthlyEarnings: Array.from(earningsMap.values()),
    },
  });
});
