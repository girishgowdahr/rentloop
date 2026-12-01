import { Review } from '../models/Review.js';
import { Booking } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createAndEmitNotification } from '../services/notificationService.js';

const recalculateRatings = async ({ productId, revieweeId }) => {
  if (productId) {
    const productStats = await Review.aggregate([
      { $match: { product: productId, reviewType: 'product_and_owner' } },
      {
        $group: {
          _id: '$product',
          avg: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);
    const stats = productStats[0] || { avg: 0, count: 0 };
    await Product.findByIdAndUpdate(productId, {
      ratingAverage: Math.round(stats.avg * 10) / 10,
      ratingCount: stats.count,
    });
  }

  if (revieweeId) {
    const userStats = await Review.aggregate([
      { $match: { reviewee: revieweeId } },
      {
        $group: {
          _id: '$reviewee',
          avg: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);
    const uStats = userStats[0] || { avg: 0, count: 0 };
    await User.findByIdAndUpdate(revieweeId, {
      ratingAverage: Math.round(uStats.avg * 10) / 10,
      ratingCount: uStats.count,
    });
  }
};

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;

  if (!bookingId || !rating || !comment) {
    throw new AppError('bookingId, rating, and comment are required.', 400);
  }

  const booking = await Booking.findById(bookingId).populate('product', 'title');
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.status !== 'COMPLETED') {
    throw new AppError(
      'Reviews can only be submitted after a rental is COMPLETED.',
      400
    );
  }

  const isRenter = String(booking.renter) === String(req.user._id);
  const isOwner = String(booking.owner) === String(req.user._id);

  if (!isRenter && !isOwner) {
    throw new AppError('Only participants of this booking can leave a review.', 403);
  }

  const reviewType = isRenter ? 'product_and_owner' : 'renter';
  const reviewee = isRenter ? booking.owner : booking.renter;

  const duplicate = await Review.findOne({
    booking: booking._id,
    reviewer: req.user._id,
    reviewType,
  });
  if (duplicate) {
    throw new AppError('You have already submitted a review for this booking.', 409);
  }

  const review = await Review.create({
    booking: booking._id,
    product: booking.product._id,
    reviewer: req.user._id,
    reviewee,
    reviewType,
    rating: Number(rating),
    comment,
  });

  if (isRenter) booking.renterReviewed = true;
  if (isOwner) booking.ownerReviewed = true;
  await booking.save();

  await recalculateRatings({
    productId: isRenter ? booking.product._id : null,
    revieweeId: reviewee,
  });

  await createAndEmitNotification({
    recipient: reviewee,
    sender: req.user._id,
    type: 'REVIEW_RECEIVED',
    title: 'New Review Received',
    message: `${req.user.name} left a ${rating}-star review for "${booking.product.title}".`,
    link: `/products/${booking.product._id}`,
    relatedId: review._id,
  });

  const populated = await Review.findById(review._id)
    .populate('reviewer', 'name avatar role')
    .populate('reviewee', 'name avatar role');

  res.status(201).json({ success: true, review: populated });
});

export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    product: req.params.productId,
    reviewType: 'product_and_owner',
  })
    .populate('reviewer', 'name avatar role')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reviews });
});

export const getUserReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ reviewee: req.params.userId })
    .populate('reviewer', 'name avatar role')
    .populate('product', 'title images')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reviews });
});
