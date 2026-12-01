import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    categorySlug: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      default: 'Generic',
    },
    condition: {
      type: String,
      enum: ['Like New', 'Excellent', 'Good', 'Fair'],
      default: 'Excellent',
      required: true,
    },
    dailyPrice: {
      type: Number,
      required: [true, 'Daily rental price is required'],
      min: [1, 'Daily price must be at least 1'],
    },
    securityDeposit: {
      type: Number,
      required: [true, 'Security deposit is required'],
      min: [0, 'Security deposit cannot be negative'],
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
      },
    ],
    pickupLocation: {
      address: { type: String, required: [true, 'Pickup address is required'] },
      city: { type: String, required: [true, 'City is required'], trim: true },
      state: { type: String, default: 'Karnataka', trim: true },
      postalCode: { type: String, default: '' },
      coordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number], // [longitude, latitude]
          required: true,
          default: [77.5946, 12.9716],
        },
      },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    unavailableDates: [
      {
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        reason: { type: String, default: 'Owner blocked' },
      },
    ],
    listingStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'approved',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    specifications: [
      {
        label: String,
        value: String,
      },
    ],
    rules: {
      type: [String],
      default: ['Handle with care and return in original condition'],
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    bookingsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
productSchema.index({
  title: 'text',
  description: 'text',
  brand: 'text',
  'pickupLocation.city': 'text',
  categorySlug: 'text',
});
productSchema.index({ dailyPrice: 1, ratingAverage: -1, createdAt: -1 });

export const Product = mongoose.model('Product', productSchema);
