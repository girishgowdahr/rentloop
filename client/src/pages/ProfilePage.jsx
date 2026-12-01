import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, MapPin, Save } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LocationMap } from '../components/LocationMap';
import { formatINR } from '../utils/formatters';

export const ProfilePage = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [city, setCity] = useState(user?.location?.city || 'Bengaluru');
  const [address, setAddress] = useState(user?.location?.address || '');
  const [interests, setInterests] = useState(user?.interests || []);
  const [coords, setCoords] = useState(() => {
    const c = user?.location?.coordinates?.coordinates;
    return c?.length === 2 ? { lat: c[1], lng: c[0] } : { lat: 12.9716, lng: 77.5946 };
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || []));
  }, []);

  const toggleInterest = (slug) => {
    setInterests((prev) =>
      prev.includes(slug) ? prev.filter((i) => i !== slug) : [...prev, slug]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', {
        name,
        phone,
        bio,
        city,
        address,
        lat: coords.lat,
        lng: coords.lng,
        interests,
      });
      await refreshUser();
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-indigo-900 text-white flex items-center justify-center">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Account Profile & Preferences
          </h1>
          <p className="text-sm text-slate-500">
            {user?.email} · Role: <span className="uppercase font-semibold">{user?.role}</span>
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              City
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Neighborhood / Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Bio
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Rental Interests (powers personalized recommendations)
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => toggleInterest(cat.slug)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  interests.includes(cat.slug)
                    ? 'bg-indigo-900 text-white border-indigo-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Click on Map to Set Default Location ({coords.lat}, {coords.lng})
          </label>
          <LocationMap
            pickerMode={true}
            selectedPosition={coords}
            onPickLocation={setCoords}
            center={[coords.lat, coords.lng]}
            height="240px"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Recently Viewed */}
      {user?.recentlyViewed?.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900">
            Recently Viewed Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {user.recentlyViewed
              .filter((rv) => rv.product)
              .slice(0, 6)
              .map((rv) => (
                <Link
                  key={rv.product._id}
                  to={`/products/${rv.product._id}`}
                  className="p-3 rounded-2xl border border-slate-200 hover:border-indigo-300 transition flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 truncate">
                      {rv.product.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {rv.product.pickupLocation?.city}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-indigo-700 shrink-0">
                    {formatINR(rv.product.dailyPrice)}
                  </span>
                </Link>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
