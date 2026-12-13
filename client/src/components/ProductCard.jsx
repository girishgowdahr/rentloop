import { Link } from 'react-router-dom';
import { Heart, MapPin, Star, ShieldCheck } from 'lucide-react';
import { FALLBACK_PRODUCT_IMAGE, formatINR } from '../utils/formatters';

export const ProductCard = ({
  product,
  isWishlisted = false,
  onToggleWishlist = null,
  showReason = false,
}) => {
  const imageUrl = product.images?.[0]?.url || FALLBACK_PRODUCT_IMAGE;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <Link to={`/products/${product._id}`} className="block w-full h-full">
          <img
            src={imageUrl}
            alt={product.title}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 shadow-sm backdrop-blur">
            {product.condition}
          </span>
          {product.isFeatured && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow-sm">
              Featured
            </span>
          )}
        </div>

        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleWishlist(product._id);
            }}
            aria-label="Toggle wishlist"
            className={`absolute top-3 right-3 p-2 rounded-full shadow-sm backdrop-blur transition ${
              isWishlisted
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-rose-500'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        {showReason && product.recommendationReason && (
          <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5 self-start mb-2">
            {product.recommendationReason}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
          <span className="font-medium text-indigo-700 truncate">
            {product.category?.name || product.categorySlug}
          </span>
          <span className="flex items-center gap-1 shrink-0 font-medium text-slate-700">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            {product.ratingAverage ? product.ratingAverage.toFixed(1) : 'New'}
            {product.ratingCount > 0 && (
              <span className="text-slate-400">({product.ratingCount})</span>
            )}
          </span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="font-display font-bold text-slate-900 text-base leading-snug line-clamp-2 hover:text-indigo-700 transition-colors"
        >
          {product.title}
        </Link>

        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">
            {product.pickupLocation?.city || 'Bengaluru'}
            {product.distanceKm !== null && product.distanceKm !== undefined
              ? ` · ${product.distanceKm} km away`
              : ''}
          </span>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between">
          <div>
            <span className="text-lg font-bold text-slate-900">
              {formatINR(product.dailyPrice)}
            </span>
            <span className="text-xs text-slate-500"> / day</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Dep. {formatINR(product.securityDeposit)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
