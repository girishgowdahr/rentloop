import { Category } from '../models/Category.js';

const DEFAULT_CATEGORIES = [
  {
    name: 'Cameras & Photography',
    slug: 'cameras-photography',
    description: 'DSLR, mirrorless cameras, cinema lenses, gimbals, and lighting kits',
    icon: 'Camera',
  },
  {
    name: 'Electronics & Gadgets',
    slug: 'electronics-gadgets',
    description: 'Drones, action cams, projectors, VR headsets, and audio gear',
    icon: 'Cpu',
  },
  {
    name: 'Laptops & Computers',
    slug: 'laptops-computers',
    description: 'MacBook Pros, creator workstations, monitors, and drawing tablets',
    icon: 'Laptop',
  },
  {
    name: 'Tools & Machinery',
    slug: 'tools-machinery',
    description: 'Cordless drills, laser levels, pressure washers, and workshop tools',
    icon: 'Wrench',
  },
  {
    name: 'Sports Equipment',
    slug: 'sports-equipment',
    description: 'Road bikes, tennis rackets, kayaks, and fitness equipment',
    icon: 'Bike',
  },
  {
    name: 'Event Equipment',
    slug: 'event-equipment',
    description: 'PA speakers, party lighting, microphones, and folding canopies',
    icon: 'Music',
  },
  {
    name: 'Travel & Camping',
    slug: 'travel-camping',
    description: '4-person tents, sleeping bags, trekking backpacks, and roof boxes',
    icon: 'Tent',
  },
  {
    name: 'Other Reusable Products',
    slug: 'other-reusable-products',
    description: 'Musical instruments, board games, sewing machines, and specialty items',
    icon: 'Package',
  },
];

/**
 * Non-destructively populates default rental categories ONLY when the
 * categories collection is empty so owners can create listings without
 * running destructive seed scripts.
 */
export const ensureDefaultCategories = async () => {
  try {
    const count = await Category.countDocuments();
    if (count > 0) return;
    await Category.insertMany(DEFAULT_CATEGORIES, { ordered: false });
    console.log(`Initialized ${DEFAULT_CATEGORIES.length} default RentLoop categories.`);
  } catch (err) {
    console.warn('Skipping default category initialization:', err.message);
  }
};
