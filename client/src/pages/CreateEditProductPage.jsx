import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { UploadCloud, MapPin, Save } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { LocationMap } from '../components/LocationMap';

export const CreateEditProductPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [coords, setCoords] = useState({ lat: 12.9716, lng: 77.5946 });
  const [files, setFiles] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      condition: 'Excellent',
      city: 'Bengaluru',
      state: 'Karnataka',
    },
  });

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || []));
    if (isEdit) {
      api.get(`/products/${id}`).then(({ data }) => {
        const p = data.product;
        reset({
          title: p.title,
          description: p.description,
          categorySlug: p.categorySlug,
          brand: p.brand,
          condition: p.condition,
          dailyPrice: p.dailyPrice,
          securityDeposit: p.securityDeposit,
          address: p.pickupLocation?.address,
          city: p.pickupLocation?.city,
          state: p.pickupLocation?.state,
          rulesText: (p.rules || []).join('\n'),
        });
        const c = p.pickupLocation?.coordinates?.coordinates;
        if (c?.length === 2) setCoords({ lat: c[1], lng: c[0] });
      });
    }
  }, [id, isEdit, reset]);

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('description', values.description);
      formData.append('categorySlug', values.categorySlug);
      formData.append('brand', values.brand || 'Generic');
      formData.append('condition', values.condition);
      formData.append('dailyPrice', values.dailyPrice);
      formData.append('securityDeposit', values.securityDeposit || 0);
      formData.append('address', values.address);
      formData.append('city', values.city);
      formData.append('state', values.state);
      formData.append('lat', coords.lat);
      formData.append('lng', coords.lng);

      if (values.rulesText) {
        const rulesArr = values.rulesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
        formData.append('rules', JSON.stringify(rulesArr));
      }

      if (imageUrlInput.trim()) {
        formData.append('imageUrls', JSON.stringify([imageUrlInput.trim()]));
      }

      Array.from(files).forEach((f) => formData.append('images', f));

      if (isEdit) {
        await api.put(`/products/${id}`, formData);
        showToast('Listing updated successfully!', 'success');
      } else {
        await api.post('/products', formData);
        showToast('Listing published successfully!', 'success');
      }
      navigate('/dashboard/owner');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-6">
        {isEdit ? 'Edit Rental Listing' : 'Create New Rental Listing'}
      </h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Product Title *
          </label>
          <input
            {...register('title', { required: 'Title is required', minLength: 3 })}
            placeholder="e.g. Sony Alpha A7 IV Mirrorless DSLR Camera Kit"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          {errors.title && (
            <p className="text-xs text-rose-600 mt-1">{errors.title.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category *
            </label>
            <select
              {...register('categorySlug', { required: 'Category is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand
            </label>
            <input
              {...register('brand')}
              placeholder="Sony, Canon, Bosch..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Condition
            </label>
            <select
              {...register('condition')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="Like New">Like New</option>
              <option value="Excellent">Excellent</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Daily Rental Price (INR) *
            </label>
            <input
              type="number"
              min="1"
              {...register('dailyPrice', { required: 'Daily price is required', min: 1 })}
              placeholder="1500"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Refundable Security Deposit (INR) *
            </label>
            <input
              type="number"
              min="0"
              {...register('securityDeposit', { required: true, min: 0 })}
              placeholder="4000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Detailed Description *
          </label>
          <textarea
            rows={4}
            {...register('description', {
              required: 'Description is required',
              minLength: 10,
            })}
            placeholder="Describe included accessories, battery life, usage tips..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        {/* Images */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Upload Product Images
            </label>
            <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-4 cursor-pointer hover:border-indigo-500 text-sm text-slate-600">
              <UploadCloud className="w-5 h-5 text-indigo-700" />
              <span>
                {files.length > 0
                  ? `${files.length} file(s) selected`
                  : 'Choose JPG/PNG files'}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setFiles(e.target.files)}
                className="hidden"
              />
            </label>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Or Paste External Image URL
            </label>
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        {/* Pickup Location */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pickup Street / Landmark *
              </label>
              <input
                {...register('address', { required: 'Pickup address is required' })}
                placeholder="100 Feet Road, Indiranagar"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City *
              </label>
              <input
                {...register('city', { required: 'City is required' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Click Map to Pin Exact Pickup Coordinates ({coords.lat}, {coords.lng})
          </label>
          <LocationMap
            pickerMode={true}
            selectedPosition={coords}
            onPickLocation={setCoords}
            center={[coords.lat, coords.lng]}
            height="250px"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Rental Rules (one per line)
          </label>
          <textarea
            rows={2}
            {...register('rulesText')}
            placeholder="Carry original Govt ID at pickup&#10;Return batteries charged"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white font-semibold text-sm"
        >
          <Save className="w-4 h-4" />
          {submitting ? 'Saving Listing...' : isEdit ? 'Update Listing' : 'Publish Listing'}
        </button>
      </form>
    </div>
  );
};
