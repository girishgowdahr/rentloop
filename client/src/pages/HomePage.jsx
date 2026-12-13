import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Camera,
  Cpu,
  Laptop,
  Wrench,
  Bike,
  Music,
  Tent,
  Package,
  ShieldCheck,
  CalendarCheck2,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Wallet,
  Clock,
  CheckCircle2,
  MapPin,
  Star,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ProductCard } from '../components/ProductCard';

const CATEGORY_ICON_MAP = {
  Camera,
  Cpu,
  Laptop,
  Wrench,
  Bike,
  Music,
  Tent,
  Package,
};

const DEMO_TESTIMONIALS = [
  {
    name: 'Siddharth Kulkarni',
    role: 'Freelance Cinematographer (Demo Review)',
    quote:
      'Renting a Sony A7 IV and RS 3 gimbal from a verified owner in Indiranagar saved me ₹1.8L upfront on a client shoot.',
    rating: 5,
  },
  {
    name: 'Neha Deshpande',
    role: 'Verified Gear Owner (Demo Review)',
    quote:
      'My camping tents and GoPro kit used to sit in a cupboard 11 months a year. Now they earn steady weekend income.',
    rating: 5,
  },
  {
    name: 'Raghavendra Pai',
    role: 'Product Designer (Demo Review)',
    quote:
      'Conflict-free date locking and real-time chat made borrowing an M3 Max MacBook for a 4-day sprint effortless.',
    rating: 5,
  },
];

export const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const hasToken = Boolean(localStorage.getItem('rentloop_token'));
        const [catRes, featRes, recRes, wishRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products/featured'),
          api.get('/products/recommendations?limit=4'),
          hasToken ? api.get('/wishlist').catch(() => null) : Promise.resolve(null),
        ]);
        setCategories(catRes.data.categories || []);
        setFeatured(featRes.data.products || []);
        setRecommended(recRes.data.products || []);

        if (wishRes?.data) {
          setWishlistIds(
            new Set((wishRes.data.wishlist || []).map((w) => w.product._id))
          );
        } else {
          setWishlistIds(new Set());
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, [isAuthenticated]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city.trim()) params.set('city', city.trim());
    navigate(`/explore?${params.toString()}`);
  };

  const handleToggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please log in to save items to your wishlist.', 'info');
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/wishlist/toggle/${productId}`);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (data.wishlisted) next.add(productId);
        else next.delete(productId);
        return next;
      });
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      {/* 1. Hero + 2. Search Bar */}
      <section className="bg-slate-950 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-900/80 border border-indigo-700 text-emerald-300 text-xs font-semibold mb-5">
              <ShieldCheck className="w-4 h-4" />
              Conflict-Free Real-Time P2P Rental Marketplace
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Rent the gear you need.{' '}
              <span className="text-emerald-400">Monetize what you own.</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Discover cameras, creator laptops, power tools, and outdoor equipment from
              trusted owners nearby—backed by atomic date locking, real-time chat, and
              escrow-protected security deposits.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 bg-white rounded-2xl p-2 shadow-xl flex flex-col sm:flex-row gap-2 max-w-2xl"
            >
              <div className="flex items-center flex-1 px-3 py-2 border-b sm:border-b-0 sm:border-r border-slate-200">
                <Search className="w-5 h-5 text-slate-400 mr-2.5 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Try 'Sony DSLR', 'MacBook', 'Camping Tent'..."
                  className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <div className="flex items-center sm:w-44 px-3 py-2">
                <MapPin className="w-4 h-4 text-emerald-600 mr-2 shrink-0" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (Bengaluru)"
                  className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition shrink-0"
              >
                Search Rentals
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Zero Double-Bookings
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Socket.IO Instant Chat
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                OpenStreetMap Discovery
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Popular Rental Categories
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Explore curated equipment across 8 everyday and pro categories
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-semibold text-indigo-700 hover:text-indigo-800 flex items-center gap-1"
          >
            All Categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat.icon] || Package;
            return (
              <Link
                key={cat._id}
                to={`/explore?category=${cat.slug}`}
                className="group bg-white border border-slate-200 rounded-2xl p-4 hover:border-indigo-300 hover:shadow-md transition flex items-center gap-3.5"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-800 group-hover:bg-indigo-900 group-hover:text-white flex items-center justify-center transition shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-slate-900 truncate">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {cat.productCount || 0} listings
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Rental Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Featured Rental Listings
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Top-rated gear ready for instant booking requests
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-semibold text-indigo-700 hover:text-indigo-800 flex items-center gap-1"
          >
            Explore Marketplace <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-80 rounded-2xl bg-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.slice(0, 8).map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                isWishlisted={wishlistIds.has(product._id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        )}
      </section>

      {/* 8. Smart Recommendations */}
      {recommended.length > 0 && (
        <section className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-1">
                  <Sparkles className="w-4 h-4" />
                  Intelligent Discovery Engine
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Recommended For You
                </h2>
              </div>
              <Link
                to="/explore?sort=popular"
                className="text-sm font-semibold text-indigo-700 hover:text-indigo-800 flex items-center gap-1"
              >
                View More <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommended.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  isWishlisted={wishlistIds.has(product._id)}
                  onToggleWishlist={handleToggleWishlist}
                  showReason={true}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. How RentLoop Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl font-bold text-slate-900">
            How RentLoop Works
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            End-to-end verified workflow from date selection to safe return
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              icon: Search,
              step: '01',
              title: 'Discover Nearby',
              desc: 'Filter by category, price, condition, or OpenStreetMap distance around your neighborhood.',
            },
            {
              icon: CalendarCheck2,
              step: '02',
              title: 'Lock Dates Safely',
              desc: 'Pick your rental window. Backend availability validation guarantees zero overlapping bookings.',
            },
            {
              icon: MessageSquare,
              step: '03',
              title: 'Chat & Pay in Escrow',
              desc: 'Message the owner in real time via Socket.IO and complete test-mode checkout once accepted.',
            },
            {
              icon: ShieldCheck,
              step: '04',
              title: 'Use, Return & Review',
              desc: 'Complete the handover, get your security deposit released, and leave mutual trust ratings.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl border border-slate-200 p-6 relative"
            >
              <span className="text-xs font-bold text-emerald-600 tracking-wider">
                STEP {item.step}
              </span>
              <div className="w-11 h-11 rounded-xl bg-indigo-900 text-white flex items-center justify-center my-4">
                <item.icon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-slate-900 text-base">
                {item.title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6 & 7. Benefits for Owners & Renters */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-indigo-950 text-white rounded-3xl p-8 flex flex-col justify-between">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-indigo-900 text-emerald-300 text-xs font-semibold mb-4">
                FOR GEAR OWNERS
              </span>
              <h3 className="font-display text-2xl font-bold">
                Turn idle equipment into recurring income
              </h3>
              <ul className="mt-6 space-y-3.5 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <Wallet className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  Set your own daily pricing, refundable security deposit, and pickup rules.
                </li>
                <li className="flex items-start gap-3">
                  <CalendarCheck2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  Approve or decline requests manually and block dates anytime from your dashboard.
                </li>
                <li className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  Track earnings, listing views, and renter ratings with built-in dispute protection.
                </li>
              </ul>
            </div>
            <Link
              to="/register?role=owner"
              className="mt-8 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition self-start"
            >
              Start Listing as Owner <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-8 flex flex-col justify-between">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold mb-4">
                FOR RENTERS
              </span>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Access pro-grade gear at a fraction of retail cost
              </h3>
              <ul className="mt-6 space-y-3.5 text-sm text-slate-600">
                <li className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
                  Rent for a single day, weekend trip, or multi-week project with transparent pricing.
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
                  Find verified owners within your city radius using interactive OpenStreetMap pins.
                </li>
                <li className="flex items-start gap-3">
                  <MessageSquare className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
                  Real-time messaging, instant booking status alerts, and verified review history.
                </li>
              </ul>
            </div>
            <Link
              to="/explore"
              className="mt-8 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white font-semibold text-sm transition self-start"
            >
              Browse Available Rentals <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Customer Testimonials (Clearly Identified Demo Data) */}
      <section className="bg-slate-100 border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Sample Community Feedback (Demo Data)
            </span>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
              Trusted by Renters & Owners
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
              >
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-4 h-4 text-amber-500 fill-amber-500"
                    />
                  ))}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  “{t.quote}”
                </p>
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
