import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { Booking, ACTIVE_BLOCKING_STATES } from '../models/Booking.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { persistUploadedFiles } from '../middleware/upload.js';
import { haversineDistanceKm } from '../utils/geoUtils.js';
import { getRecommendedProducts } from '../services/recommendationService.js';
import { logAudit } from '../utils/audit.js';

const buildSlug = (title) =>
  `${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${Math.random().toString(36).slice(2, 7)}`;

export const getProducts = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    minPrice,
    maxPrice,
    city,
    condition,
    sort = 'newest',
    page = 1,
    limit = 12,
    lat,
    lng,
    radiusKm,
    featured,
    availableOnly,
  } = req.query;

  const filter = { listingStatus: 'approved' };

  if (availableOnly === 'true') {
    filter.isAvailable = true;
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }
  if (category && category !== 'all') {
    filter.categorySlug = category.toLowerCase();
  }
  if (condition && condition !== 'all') {
    filter.condition = condition;
  }
  if (city && city.trim()) {
    filter['pickupLocation.city'] = { $regex: city.trim(), $options: 'i' };
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.dailyPrice = {};
    if (minPrice !== undefined && minPrice !== '') filter.dailyPrice.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.dailyPrice.$lte = Number(maxPrice);
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { brand: regex },
      { categorySlug: regex },
      { 'pickupLocation.city': regex },
      { 'pickupLocation.address': regex },
    ];
  }

  // Persist search history for authenticated users
  if (req.user && (q || category)) {
    User.findByIdAndUpdate(req.user._id, {
      $push: {
        searchHistory: {
          $each: [{ query: q || '', category: category || '', searchedAt: new Date() }],
          $slice: -20,
        },
      },
    }).catch(() => {});
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { dailyPrice: 1 },
    price_desc: { dailyPrice: -1 },
    rating: { ratingAverage: -1, ratingCount: -1 },
    popular: { bookingsCount: -1, viewsCount: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

  // If geographic radius filter is active, compute distance and filter cleanly
  const hasGeo = lat !== undefined && lng !== undefined && lat !== '' && lng !== '';
  if (hasGeo && radiusKm) {
    const allMatches = await Product.find(filter)
      .populate('category', 'name slug icon')
      .populate('owner', 'name avatar ratingAverage ratingCount location.city')
      .sort(sortOption)
      .lean();

    const userLat = Number(lat);
    const userLng = Number(lng);
    const maxRadius = Number(radiusKm);

    const withDistances = allMatches
      .map((item) => {
        const coords = item.pickupLocation?.coordinates?.coordinates;
        const distanceKm =
          coords?.length === 2
            ? haversineDistanceKm(userLat, userLng, coords[1], coords[0])
            : null;
        return { ...item, distanceKm };
      })
      .filter((item) => item.distanceKm !== null && item.distanceKm <= maxRadius);

    if (sort === 'distance') {
      withDistances.sort((a, b) => a.distanceKm - b.distanceKm);
    }

    const total = withDistances.length;
    const paginated = withDistances.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return res.json({
      success: true,
      products: paginated,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  }

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .populate('category', 'name slug icon')
      .populate('owner', 'name avatar ratingAverage ratingCount location.city')
      .sort(sortOption)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
  ]);

  const enriched = hasGeo
    ? products.map((item) => {
        const coords = item.pickupLocation?.coordinates?.coordinates;
        const distanceKm =
          coords?.length === 2
            ? haversineDistanceKm(Number(lat), Number(lng), coords[1], coords[0])
            : null;
        return { ...item, distanceKm };
      })
    : products;

  res.json({
    success: true,
    products: enriched,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getFeaturedProducts = asyncHandler(async (_req, res) => {
  const products = await Product.find({
    listingStatus: 'approved',
    isAvailable: true,
  })
    .sort({ isFeatured: -1, ratingAverage: -1, bookingsCount: -1 })
    .limit(8)
    .populate('category', 'name slug icon')
    .populate('owner', 'name avatar ratingAverage ratingCount location.city')
    .lean();

  res.json({ success: true, products });
});

export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = id.match(/^[0-9a-fA-F]{24}$/) ? { _id: id } : { slug: id };

  const product = await Product.findOne(query)
    .populate('category', 'name slug icon')
    .populate('owner', 'name avatar bio ratingAverage ratingCount location.city createdAt isOnline');

  if (!product) {
    throw new AppError('Product listing not found.', 404);
  }

  // Increment views
  Product.findByIdAndUpdate(product._id, { $inc: { viewsCount: 1 } }).catch(() => {});

  // Track recently viewed for authenticated user
  if (req.user) {
    User.findById(req.user._id)
      .then(async (u) => {
        if (!u) return;
        u.recentlyViewed = [
          { product: product._id, viewedAt: new Date() },
          ...(u.recentlyViewed || []).filter(
            (rv) => String(rv.product) !== String(product._id)
          ),
        ].slice(0, 12);
        await u.save({ validateBeforeSave: false });
      })
      .catch(() => {});
  }

  // Fetch booked date ranges so calendar UI can render unavailable dates
  const activeBookings = await Booking.find({
    product: product._id,
    status: { $in: ACTIVE_BLOCKING_STATES },
    endDate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  })
    .select('startDate endDate status')
    .lean();

  const related = await getRecommendedProducts({
    user: req.user || null,
    referenceProduct: product,
    limit: 4,
  });

  res.json({
    success: true,
    product,
    bookedRanges: activeBookings,
    relatedProducts: related,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    categoryId,
    categorySlug,
    brand,
    condition,
    dailyPrice,
    securityDeposit,
    address,
    city,
    state,
    postalCode,
    lat,
    lng,
    specifications,
    rules,
    imageUrls,
  } = req.body;

  const category = categoryId
    ? await Category.findById(categoryId)
    : await Category.findOne({ slug: categorySlug });

  if (!category) {
    throw new AppError('Valid category is required.', 400);
  }

  const uploadedImages = await persistUploadedFiles(req.files || [], req);
  let extraImages = [];
  if (imageUrls) {
    const parsed = Array.isArray(imageUrls)
      ? imageUrls
      : typeof imageUrls === 'string'
      ? JSON.parse(imageUrls)
      : [];
    extraImages = parsed
      .filter((u) => typeof u === 'string' && u.trim())
      .map((u) => ({ url: u.trim(), publicId: '' }));
  }

  const images = [...uploadedImages, ...extraImages];
  if (images.length === 0) {
    images.push({
      url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
      publicId: 'default-placeholder',
    });
  }

  let parsedSpecs = [];
  if (specifications) {
    parsedSpecs =
      typeof specifications === 'string' ? JSON.parse(specifications) : specifications;
  }

  let parsedRules = [];
  if (rules) {
    parsedRules = typeof rules === 'string' ? JSON.parse(rules) : rules;
  }

  const parsedLat = lat !== undefined && lat !== '' ? Number(lat) : 12.9716;
  const parsedLng = lng !== undefined && lng !== '' ? Number(lng) : 77.5946;

  const product = await Product.create({
    title,
    slug: buildSlug(title),
    description,
    category: category._id,
    categorySlug: category.slug,
    brand: brand || 'Generic',
    condition: condition || 'Excellent',
    dailyPrice: Number(dailyPrice),
    securityDeposit: Number(securityDeposit || 0),
    images,
    pickupLocation: {
      address: address || 'Central Pickup Point',
      city: city || 'Bengaluru',
      state: state || 'Karnataka',
      postalCode: postalCode || '',
      coordinates: {
        type: 'Point',
        coordinates: [parsedLng, parsedLat],
      },
    },
    owner: req.user._id,
    specifications: parsedSpecs,
    rules: parsedRules.length > 0 ? parsedRules : undefined,
    listingStatus: 'approved',
  });

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_CREATED',
    targetType: 'Product',
    targetId: product._id,
    details: { title: product.title, dailyPrice: product.dailyPrice },
  });

  const populated = await Product.findById(product._id)
    .populate('category', 'name slug icon')
    .populate('owner', 'name avatar ratingAverage');

  res.status(201).json({ success: true, product: populated });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  if (
    String(product.owner) !== String(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new AppError('You are not authorized to update this listing.', 403);
  }

  const updatable = [
    'title',
    'description',
    'brand',
    'condition',
    'dailyPrice',
    'securityDeposit',
    'isAvailable',
  ];
  updatable.forEach((field) => {
    if (req.body[field] !== undefined) {
      product[field] =
        field === 'dailyPrice' || field === 'securityDeposit'
          ? Number(req.body[field])
          : req.body[field];
    }
  });

  if (req.body.categoryId || req.body.categorySlug) {
    const cat = req.body.categoryId
      ? await Category.findById(req.body.categoryId)
      : await Category.findOne({ slug: req.body.categorySlug });
    if (cat) {
      product.category = cat._id;
      product.categorySlug = cat.slug;
    }
  }

  if (
    req.body.address ||
    req.body.city ||
    req.body.state ||
    (req.body.lat !== undefined && req.body.lng !== undefined)
  ) {
    product.pickupLocation = {
      address: req.body.address ?? product.pickupLocation.address,
      city: req.body.city ?? product.pickupLocation.city,
      state: req.body.state ?? product.pickupLocation.state,
      postalCode: req.body.postalCode ?? product.pickupLocation.postalCode,
      coordinates: {
        type: 'Point',
        coordinates:
          req.body.lat !== undefined && req.body.lng !== undefined
            ? [Number(req.body.lng), Number(req.body.lat)]
            : product.pickupLocation.coordinates.coordinates,
      },
    };
  }

  if (req.files && req.files.length > 0) {
    const newImages = await persistUploadedFiles(req.files, req);
    product.images = [...product.images, ...newImages];
  }

  if (req.body.specifications) {
    product.specifications =
      typeof req.body.specifications === 'string'
        ? JSON.parse(req.body.specifications)
        : req.body.specifications;
  }

  if (req.body.rules) {
    product.rules =
      typeof req.body.rules === 'string' ? JSON.parse(req.body.rules) : req.body.rules;
  }

  await product.save();

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_UPDATED',
    targetType: 'Product',
    targetId: product._id,
  });

  res.json({ success: true, product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  if (
    String(product.owner) !== String(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new AppError('You are not authorized to delete this listing.', 403);
  }

  const activeBookingsCount = await Booking.countDocuments({
    product: product._id,
    status: { $in: ['CONFIRMED', 'ACTIVE', 'DISPUTED'] },
  });
  if (activeBookingsCount > 0) {
    throw new AppError(
      'Cannot delete a listing with confirmed or active rentals.',
      400
    );
  }

  await Product.findByIdAndDelete(product._id);

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_DELETED',
    targetType: 'Product',
    targetId: product._id,
    details: { title: product.title },
  });

  res.json({ success: true, message: 'Product listing deleted.' });
});

export const blockUnavailableDates = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);

  if (String(product.owner) !== String(req.user._id)) {
    throw new AppError('Only the listing owner can manage availability.', 403);
  }

  const { startDate, endDate, reason } = req.body;
  if (!startDate || !endDate) {
    throw new AppError('Start date and end date are required.', 400);
  }

  product.unavailableDates.push({
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    reason: reason || 'Owner unavailable',
  });
  await product.save();

  res.json({ success: true, product });
});

export const getMyListings = asyncHandler(async (req, res) => {
  const products = await Product.find({ owner: req.user._id })
    .populate('category', 'name slug icon')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, products });
});

export const getRecommendations = asyncHandler(async (req, res) => {
  const { lat, lng, limit = 6, productId } = req.query;
  let referenceProduct = null;
  if (productId) {
    referenceProduct = await Product.findById(productId).lean();
  }

  const products = await getRecommendedProducts({
    user: req.user || null,
    referenceProduct,
    lat: lat !== undefined && lat !== '' ? Number(lat) : null,
    lng: lng !== undefined && lng !== '' ? Number(lng) : null,
    limit: Number(limit),
  });

  res.json({ success: true, products });
});
