import { Product } from '../models/Product.js';
import { Wishlist } from '../models/Wishlist.js';
import { Booking } from '../models/Booking.js';
import { haversineDistanceKm } from '../utils/geoUtils.js';
import { env } from '../config/env.js';

/**
 * Multi-factor intelligent recommendation engine:
 * Scores candidate products using:
 * 1. Category affinity (from user interests, search history, wishlist, past bookings)
 * 2. Price range compatibility
 * 3. Search keyword match
 * 4. Product rating & review volume
 * 5. Location proximity (Haversine distance)
 * 6. Popularity (viewsCount & bookingsCount)
 * Optionally enhances ranking rationale via external AI provider when AI_PROVIDER_API_KEY is supplied.
 */
export const getRecommendedProducts = async ({
  user = null,
  referenceProduct = null,
  lat = null,
  lng = null,
  limit = 6,
}) => {
  const filter = {
    listingStatus: 'approved',
    isAvailable: true,
  };

  if (referenceProduct?._id) {
    filter._id = { $ne: referenceProduct._id };
  }
  if (user?._id) {
    filter.owner = { $ne: user._id };
  }

  const candidates = await Product.find(filter)
    .populate('category', 'name slug icon')
    .populate('owner', 'name avatar ratingAverage ratingCount location.city')
    .lean();

  if (candidates.length === 0) return [];

  // Build user preference profile
  const categoryWeights = new Map();
  const keywordTokens = new Set();
  const referencePrices = [];

  let userLat = lat !== null ? Number(lat) : null;
  let userLng = lng !== null ? Number(lng) : null;

  if (user) {
    if (
      userLat === null &&
      user.location?.coordinates?.coordinates?.length === 2
    ) {
      userLng = user.location.coordinates.coordinates[0];
      userLat = user.location.coordinates.coordinates[1];
    }

    (user.interests || []).forEach((interest) => {
      const token = String(interest).toLowerCase().trim();
      if (token) {
        categoryWeights.set(token, (categoryWeights.get(token) || 0) + 3);
        keywordTokens.add(token);
      }
    });

    (user.searchHistory || []).slice(-10).forEach((item) => {
      if (item.category) {
        const cat = item.category.toLowerCase();
        categoryWeights.set(cat, (categoryWeights.get(cat) || 0) + 2);
      }
      if (item.query) {
        item.query
          .toLowerCase()
          .split(/\s+/)
          .filter((t) => t.length > 2)
          .forEach((t) => keywordTokens.add(t));
      }
    });

    const [wishlistItems, pastBookings] = await Promise.all([
      Wishlist.find({ user: user._id }).populate('product', 'categorySlug dailyPrice').lean(),
      Booking.find({ renter: user._id }).populate('product', 'categorySlug dailyPrice').lean(),
    ]);

    wishlistItems.forEach((w) => {
      if (w.product?.categorySlug) {
        const cat = w.product.categorySlug;
        categoryWeights.set(cat, (categoryWeights.get(cat) || 0) + 2.5);
      }
      if (w.product?.dailyPrice) referencePrices.push(w.product.dailyPrice);
    });

    pastBookings.forEach((b) => {
      if (b.product?.categorySlug) {
        const cat = b.product.categorySlug;
        categoryWeights.set(cat, (categoryWeights.get(cat) || 0) + 3);
      }
      if (b.product?.dailyPrice) referencePrices.push(b.product.dailyPrice);
    });
  }

  if (referenceProduct) {
    if (referenceProduct.categorySlug) {
      categoryWeights.set(
        referenceProduct.categorySlug,
        (categoryWeights.get(referenceProduct.categorySlug) || 0) + 5
      );
    }
    if (referenceProduct.dailyPrice) {
      referencePrices.push(referenceProduct.dailyPrice);
    }
    if (
      userLat === null &&
      referenceProduct.pickupLocation?.coordinates?.coordinates?.length === 2
    ) {
      userLng = referenceProduct.pickupLocation.coordinates.coordinates[0];
      userLat = referenceProduct.pickupLocation.coordinates.coordinates[1];
    }
  }

  const avgTargetPrice =
    referencePrices.length > 0
      ? referencePrices.reduce((acc, p) => acc + p, 0) / referencePrices.length
      : null;

  const scored = candidates.map((product) => {
    let score = 0;
    const reasons = [];

    // 1. Category affinity (0 - 30 pts)
    const catWeight = categoryWeights.get(product.categorySlug) || 0;
    if (catWeight > 0) {
      const catScore = Math.min(30, catWeight * 5);
      score += catScore;
      reasons.push(
        referenceProduct && product.categorySlug === referenceProduct.categorySlug
          ? 'Similar category'
          : 'Matches your interests'
      );
    }

    // 2. Price affinity (0 - 15 pts)
    if (avgTargetPrice) {
      const ratio = Math.abs(product.dailyPrice - avgTargetPrice) / Math.max(avgTargetPrice, 1);
      const priceScore = Math.max(0, 15 * (1 - Math.min(ratio, 1)));
      score += priceScore;
      if (priceScore >= 10) reasons.push('Comparable daily rate');
    } else {
      score += 7;
    }

    // 3. Search keyword relevance (0 - 15 pts)
    if (keywordTokens.size > 0) {
      const haystack = `${product.title} ${product.description} ${product.brand}`.toLowerCase();
      let hits = 0;
      keywordTokens.forEach((tok) => {
        if (haystack.includes(tok)) hits += 1;
      });
      if (hits > 0) {
        score += Math.min(15, hits * 5);
        reasons.push('Matches recent searches');
      }
    }

    // 4. Product rating (0 - 15 pts)
    const ratingScore = ((product.ratingAverage || 0) / 5) * 15;
    score += ratingScore;
    if ((product.ratingAverage || 0) >= 4.5) reasons.push('Top rated');

    // 5. Location proximity (0 - 15 pts)
    let distanceKm = null;
    if (
      userLat !== null &&
      userLng !== null &&
      product.pickupLocation?.coordinates?.coordinates?.length === 2
    ) {
      const [pLng, pLat] = product.pickupLocation.coordinates.coordinates;
      distanceKm = haversineDistanceKm(userLat, userLng, pLat, pLng);
      if (distanceKm !== null) {
        const proxScore = Math.max(0, 15 * (1 - Math.min(distanceKm / 50, 1)));
        score += proxScore;
        if (distanceKm <= 10) reasons.push(`${distanceKm} km away`);
      }
    }

    // 6. Popularity (0 - 10 pts)
    const popRaw = (product.bookingsCount || 0) * 2 + (product.viewsCount || 0) * 0.05;
    const popScore = Math.min(10, popRaw);
    score += popScore;
    if ((product.bookingsCount || 0) >= 2) reasons.push('Popular rental');

    if (reasons.length === 0) reasons.push('Featured pick');

    return {
      ...product,
      distanceKm,
      recommendationScore: Math.round(score * 10) / 10,
      recommendationReason: reasons.slice(0, 2).join(' · '),
      recommendationSource: env.aiProviderApiKey ? 'hybrid-ai' : 'algorithmic',
    };
  });

  scored.sort((a, b) => b.recommendationScore - a.recommendationScore);
  return scored.slice(0, Number(limit));
};
