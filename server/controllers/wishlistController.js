import { Wishlist } from '../models/Wishlist.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const items = await Wishlist.find({ user: req.user._id })
    .populate({
      path: 'product',
      populate: [
        { path: 'category', select: 'name slug' },
        { path: 'owner', select: 'name avatar ratingAverage' },
      ],
    })
    .sort({ createdAt: -1 })
    .lean();

  const validItems = items.filter((item) => item.product !== null);
  res.json({ success: true, wishlist: validItems });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404);

  const existing = await Wishlist.findOne({
    user: req.user._id,
    product: productId,
  });

  if (existing) {
    await Wishlist.findByIdAndDelete(existing._id);
    return res.json({
      success: true,
      wishlisted: false,
      message: 'Removed from wishlist.',
    });
  }

  await Wishlist.create({ user: req.user._id, product: productId });
  res.status(201).json({
    success: true,
    wishlisted: true,
    message: 'Added to wishlist.',
  });
});
