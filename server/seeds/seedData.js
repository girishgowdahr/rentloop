import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Review } from '../models/Review.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Notification } from '../models/Notification.js';
import { Wishlist } from '../models/Wishlist.js';
import { Dispute } from '../models/Dispute.js';
import { AuditLog } from '../models/AuditLog.js';

export const seedDatabase = async () => {
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    Review.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
    Notification.deleteMany({}),
    Wishlist.deleteMany({}),
    Dispute.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  // 1. Seed Users (1 Admin, 3 Owners, 3 Renters)
  const admin = await User.create({
    name: 'Vikram Rao (Admin)',
    email: 'admin@rentloop.demo',
    password: 'Admin@123',
    role: 'admin',
    phone: '+91 98000 00001',
    bio: 'RentLoop Trust & Platform Operations Administrator.',
    location: {
      address: 'MG Road, Bengaluru',
      city: 'Bengaluru',
      state: 'Karnataka',
      coordinates: { type: 'Point', coordinates: [77.6066, 12.9755] },
    },
  });

  const owners = await User.create([
    {
      name: 'Arjun Menon',
      email: 'arjun@rentloop.demo',
      password: 'Owner@123',
      role: 'owner',
      phone: '+91 98450 11101',
      bio: 'Commercial photographer & drone pilot sharing cinema-grade camera gear.',
      interests: ['cameras-photography', 'electronics-gadgets'],
      ratingAverage: 4.9,
      ratingCount: 2,
      location: {
        address: '100 Feet Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6408, 12.9784] },
      },
    },
    {
      name: 'Meera Nair',
      email: 'meera@rentloop.demo',
      password: 'Owner@123',
      role: 'owner',
      phone: '+91 98450 11102',
      bio: 'Adventure organizer & outdoor gear curator. All camping & audio equipment maintained cleanly.',
      interests: ['travel-camping', 'event-equipment', 'sports-equipment'],
      ratingAverage: 4.7,
      ratingCount: 1,
      location: {
        address: 'Koramangala 4th Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6271, 12.9352] },
      },
    },
    {
      name: 'Rohan Deshmukh',
      email: 'rohan@rentloop.demo',
      password: 'Owner@123',
      role: 'owner',
      phone: '+91 98450 11103',
      bio: 'Hardware tinkerer and woodworking enthusiast renting pro tools & workstations.',
      interests: ['tools-machinery', 'laptops-computers'],
      ratingAverage: 4.8,
      ratingCount: 1,
      location: {
        address: 'Jayanagar 3rd Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.5838, 12.9299] },
      },
    },
  ]);

  const renters = await User.create([
    {
      name: 'Ananya Sharma',
      email: 'ananya@rentloop.demo',
      password: 'Renter@123',
      role: 'renter',
      phone: '+91 99001 22201',
      bio: 'Travel filmmaker and weekend trekker.',
      interests: ['cameras-photography', 'travel-camping'],
      ratingAverage: 4.9,
      ratingCount: 1,
      location: {
        address: 'HSR Layout Sector 2',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6387, 12.9121] },
      },
    },
    {
      name: 'Karthik Hegde',
      email: 'karthik@rentloop.demo',
      password: 'Renter@123',
      role: 'renter',
      phone: '+91 99001 22202',
      bio: 'Indie developer & weekend DIY maker.',
      interests: ['laptops-computers', 'tools-machinery'],
      ratingAverage: 4.8,
      ratingCount: 1,
      location: {
        address: 'Malleshwaram 8th Cross',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.5704, 13.0035] },
      },
    },
    {
      name: 'Priya Verma',
      email: 'priya@rentloop.demo',
      password: 'Renter@123',
      role: 'renter',
      phone: '+91 99001 22203',
      bio: 'Event coordinator & cycling enthusiast.',
      interests: ['event-equipment', 'sports-equipment'],
      location: {
        address: 'Whitefield Main Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.7499, 12.9698] },
      },
    },
  ]);

  // 2. Seed Categories
  const categoryDocs = await Category.create([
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
  ]);

  const catMap = new Map(categoryDocs.map((c) => [c.slug, c._id]));

  // 3. Seed 16 Products
  const rawProducts = [
    {
      title: 'Sony Alpha A7 IV Mirrorless DSLR Kit (28-70mm Lens)',
      slug: 'sony-alpha-a7-iv-kit',
      description:
        'Full-frame 33MP hybrid mirrorless camera with 4K 60fps recording, 2 batteries, 128GB V90 SD card, and padded Lowepro bag. Ideal for weddings, shoots, and short films.',
      categorySlug: 'cameras-photography',
      brand: 'Sony',
      condition: 'Like New',
      dailyPrice: 1650,
      securityDeposit: 5000,
      owner: owners[0]._id,
      isFeatured: true,
      ratingAverage: 4.9,
      ratingCount: 2,
      viewsCount: 142,
      bookingsCount: 4,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
        },
        {
          url: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: '100 Feet Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        coordinates: { type: 'Point', coordinates: [77.6408, 12.9784] },
      },
      specifications: [
        { label: 'Sensor', value: '33MP Full-Frame Exmor R' },
        { label: 'Video', value: '4K 60p 10-bit 4:2:2' },
        { label: 'Included', value: '2x Batteries, 128GB SD, Bag' },
      ],
    },
    {
      title: 'Canon EOS R6 Mark II + RF 24-105mm f/4L',
      slug: 'canon-eos-r6-mark-ii',
      description:
        'Pro-grade Canon mirrorless camera with L-series stabilized zoom lens, dual UHS-II slots, and fast eye-tracking autofocus.',
      categorySlug: 'cameras-photography',
      brand: 'Canon',
      condition: 'Excellent',
      dailyPrice: 1850,
      securityDeposit: 6000,
      owner: owners[0]._id,
      isFeatured: true,
      ratingAverage: 4.8,
      ratingCount: 1,
      viewsCount: 98,
      bookingsCount: 3,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'CMH Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        coordinates: { type: 'Point', coordinates: [77.638, 12.9789] },
      },
      specifications: [
        { label: 'Resolution', value: '24.2MP Full-Frame' },
        { label: 'Burst', value: '40 fps Electronic Shutter' },
      ],
    },
    {
      title: 'DJI RS 3 Pro 3-Axis Motorized Gimbal Stabilizer',
      slug: 'dji-rs3-pro-gimbal',
      description:
        'Carbon-fiber cinema gimbal supporting up to 4.5kg payload. Includes briefcase handle, quick-release plate, and carrying case.',
      categorySlug: 'cameras-photography',
      brand: 'DJI',
      condition: 'Like New',
      dailyPrice: 850,
      securityDeposit: 2500,
      owner: owners[0]._id,
      isFeatured: false,
      ratingAverage: 4.7,
      ratingCount: 1,
      viewsCount: 64,
      bookingsCount: 2,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1589872307379-0ffdf9829123?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Ulsoor Lake Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.62, 12.9817] },
      },
    },
    {
      title: 'DJI Mini 4 Pro Fly More Combo Drone',
      slug: 'dji-mini-4-pro-drone',
      description:
        'Sub-249g 4K HDR vertical/horizontal drone with omnidirectional obstacle sensing, RC 2 screen controller, and 3 intelligent flight batteries.',
      categorySlug: 'electronics-gadgets',
      brand: 'DJI',
      condition: 'Like New',
      dailyPrice: 1450,
      securityDeposit: 4500,
      owner: owners[0]._id,
      isFeatured: true,
      ratingAverage: 5.0,
      ratingCount: 1,
      viewsCount: 189,
      bookingsCount: 5,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Domlur Flyover Junction',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6387, 12.961] },
      },
    },
    {
      title: 'GoPro HERO12 Black Adventure Kit + Chest Mount',
      slug: 'gopro-hero12-adventure',
      description:
        'Waterproof 5.3K60 action camera with HyperSmooth 6.0, Enduro batteries, floating grip, helmet mount, and chest harness.',
      categorySlug: 'electronics-gadgets',
      brand: 'GoPro',
      condition: 'Excellent',
      dailyPrice: 550,
      securityDeposit: 1500,
      owner: owners[1]._id,
      isFeatured: false,
      ratingAverage: 4.6,
      ratingCount: 1,
      viewsCount: 77,
      bookingsCount: 3,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Koramangala 4th Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6271, 12.9352] },
      },
    },
    {
      title: 'BenQ Full HD Portable Home Cinema Projector (3500 Lumens)',
      slug: 'benq-portable-cinema-projector',
      description:
        'Bright 1080p projector with HDMI, wireless screen casting, built-in speaker, and 100-inch foldable tripod screen.',
      categorySlug: 'electronics-gadgets',
      brand: 'BenQ',
      condition: 'Excellent',
      dailyPrice: 700,
      securityDeposit: 2000,
      owner: owners[1]._id,
      isFeatured: false,
      ratingAverage: 4.8,
      ratingCount: 1,
      viewsCount: 55,
      bookingsCount: 2,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Koramangala 6th Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6245, 12.9388] },
      },
    },
    {
      title: 'Apple MacBook Pro 16" M3 Max (36GB RAM / 1TB SSD)',
      slug: 'macbook-pro-16-m3-max',
      description:
        'Creator powerhouse ready for 4K/8K DaVinci Resolve editing, ML training, and Xcode builds. Includes 140W MagSafe charger and sleeve.',
      categorySlug: 'laptops-computers',
      brand: 'Apple',
      condition: 'Like New',
      dailyPrice: 1900,
      securityDeposit: 8000,
      owner: owners[2]._id,
      isFeatured: true,
      ratingAverage: 4.9,
      ratingCount: 1,
      viewsCount: 165,
      bookingsCount: 3,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Jayanagar 3rd Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.5838, 12.9299] },
      },
    },
    {
      title: 'Dell UltraSharp 27" 4K USB-C Hub Monitor',
      slug: 'dell-ultrasharp-27-4k',
      description:
        'Color-calibrated 4K IPS display with 90W USB-C power delivery, height-adjustable stand, and Thunderbolt cable.',
      categorySlug: 'laptops-computers',
      brand: 'Dell',
      condition: 'Excellent',
      dailyPrice: 450,
      securityDeposit: 2000,
      owner: owners[2]._id,
      isFeatured: false,
      ratingAverage: 4.7,
      ratingCount: 1,
      viewsCount: 41,
      bookingsCount: 1,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'JP Nagar 2nd Phase',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.5855, 12.9125] },
      },
    },
    {
      title: 'Bosch Professional 18V Cordless Hammer Drill & Bit Set',
      slug: 'bosch-18v-cordless-drill',
      description:
        'Brushless GSB 18V-50 hammer drill driver with two 4.0Ah batteries, fast charger, and 40-piece masonry/wood bit kit.',
      categorySlug: 'tools-machinery',
      brand: 'Bosch',
      condition: 'Excellent',
      dailyPrice: 350,
      securityDeposit: 1200,
      owner: owners[2]._id,
      isFeatured: true,
      ratingAverage: 4.8,
      ratingCount: 1,
      viewsCount: 83,
      bookingsCount: 4,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Basavanagudi Bull Temple Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.5681, 12.9422] },
      },
    },
    {
      title: 'Karcher K4 High-Pressure Car & Patio Washer (130 Bar)',
      slug: 'karcher-k4-pressure-washer',
      description:
        'Compact high-pressure washer with Vario Power spray lance, dirt blaster, foam nozzle, and 8m high-pressure hose.',
      categorySlug: 'tools-machinery',
      brand: 'Karcher',
      condition: 'Good',
      dailyPrice: 400,
      securityDeposit: 1500,
      owner: owners[2]._id,
      isFeatured: false,
      ratingAverage: 4.5,
      ratingCount: 1,
      viewsCount: 47,
      bookingsCount: 2,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Banashankari Stage 2',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.5672, 12.9255] },
      },
    },
    {
      title: 'Trek Domane AL 3 Carbon-Fork Road Bicycle (Size M)',
      slug: 'trek-domane-al3-road-bike',
      description:
        'Lightweight endurance road bike with Shimano Sora 18-speed drivetrain, helmet, bottle cage, and frame pump included.',
      categorySlug: 'sports-equipment',
      brand: 'Trek',
      condition: 'Excellent',
      dailyPrice: 600,
      securityDeposit: 2500,
      owner: owners[1]._id,
      isFeatured: true,
      ratingAverage: 4.9,
      ratingCount: 1,
      viewsCount: 112,
      bookingsCount: 3,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Cubbon Park Gate, Shivaji Nagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.5929, 12.9764] },
      },
    },
    {
      title: 'Intex Challenger K2 Inflatable Tandem Kayak + Paddles',
      slug: 'intex-k2-tandem-kayak',
      description:
        '2-person heavy-duty vinyl kayak with two aluminum oars, high-output hand pump, and 2 life vests.',
      categorySlug: 'sports-equipment',
      brand: 'Intex',
      condition: 'Good',
      dailyPrice: 750,
      securityDeposit: 2000,
      owner: owners[1]._id,
      isFeatured: false,
      ratingAverage: 4.6,
      ratingCount: 1,
      viewsCount: 52,
      bookingsCount: 1,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'HSR Layout Sector 1',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6412, 12.9141] },
      },
    },
    {
      title: 'JBL PartyBox 310 Portable PA Speaker + 2 Wireless Mics',
      slug: 'jbl-partybox-310-pa-system',
      description:
        '240W powerful event speaker with synchronized light show, 18-hour battery, wheels, and dual UHF wireless microphones.',
      categorySlug: 'event-equipment',
      brand: 'JBL',
      condition: 'Like New',
      dailyPrice: 950,
      securityDeposit: 3000,
      owner: owners[1]._id,
      isFeatured: true,
      ratingAverage: 4.9,
      ratingCount: 1,
      viewsCount: 134,
      bookingsCount: 5,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Koramangala 1st Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.633, 12.9279] },
      },
    },
    {
      title: 'Quechua Arpenaz 4-Person Waterproof Camping Tent + Mats',
      slug: 'quechua-4-person-camping-tent',
      description:
        'Easy-pitch 4-person dome tent with rainfly, 4 insulated sleeping mats, and rechargeable LED lantern.',
      categorySlug: 'travel-camping',
      brand: 'Quechua',
      condition: 'Excellent',
      dailyPrice: 450,
      securityDeposit: 1200,
      owner: owners[1]._id,
      isFeatured: true,
      ratingAverage: 4.8,
      ratingCount: 1,
      viewsCount: 121,
      bookingsCount: 6,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'BTM Layout 2nd Stage',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6101, 12.9166] },
      },
    },
    {
      title: 'Osprey Atmos AG 65L Trekking Backpack + Rain Cover',
      slug: 'osprey-atmos-65l-backpack',
      description:
        'Anti-Gravity ventilated suspension 65L expedition pack for Himalayan treks and multi-day backpacking.',
      categorySlug: 'travel-camping',
      brand: 'Osprey',
      condition: 'Like New',
      dailyPrice: 320,
      securityDeposit: 1000,
      owner: owners[1]._id,
      isFeatured: false,
      ratingAverage: 4.9,
      ratingCount: 1,
      viewsCount: 73,
      bookingsCount: 3,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Bellandur Outer Ring Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.6762, 12.926] },
      },
    },
    {
      title: 'Yamaha P-125 88-Key Weighted Digital Stage Piano + Stand',
      slug: 'yamaha-p125-digital-piano',
      description:
        'Full 88-key GHS weighted-action digital piano with sustain pedal, X-stand, and padded gig bag for rehearsals or gigs.',
      categorySlug: 'other-reusable-products',
      brand: 'Yamaha',
      condition: 'Excellent',
      dailyPrice: 650,
      securityDeposit: 2500,
      owner: owners[0]._id,
      isFeatured: false,
      ratingAverage: 4.8,
      ratingCount: 1,
      viewsCount: 68,
      bookingsCount: 2,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?auto=format&fit=crop&w=900&q=80',
        },
      ],
      pickupLocation: {
        address: 'Frazer Town Coles Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        coordinates: { type: 'Point', coordinates: [77.614, 12.9968] },
      },
    },
  ];

  const products = await Product.create(
    rawProducts.map((p) => ({
      ...p,
      category: catMap.get(p.categorySlug),
    }))
  );

  // Helper date offsets
  const dayOffset = (days) => {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() + days);
    return d;
  };

  // 4. Seed Sample Bookings across lifecycle states
  const completedBooking1 = await Booking.create({
    bookingCode: 'RLB-DEMO101',
    product: products[0]._id,
    renter: renters[0]._id,
    owner: owners[0]._id,
    startDate: dayOffset(-14),
    endDate: dayOffset(-12),
    totalDays: 3,
    dailyPrice: 1650,
    rentalCost: 4950,
    securityDeposit: 5000,
    platformFee: 248,
    totalAmount: 10198,
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    depositStatus: 'RELEASED',
    renterNote: 'Shooting a short travel documentary in Coorg.',
    ownerNote: 'Returned cleanly with all batteries charged!',
    renterReviewed: true,
    ownerReviewed: true,
    statusHistory: [
      { status: 'PENDING', changedBy: renters[0]._id, note: 'Booking requested' },
      { status: 'ACCEPTED', changedBy: owners[0]._id, note: 'Accepted' },
      { status: 'CONFIRMED', changedBy: renters[0]._id, note: 'Payment completed' },
      { status: 'ACTIVE', changedBy: owners[0]._id, note: 'Picked up' },
      { status: 'COMPLETED', changedBy: owners[0]._id, note: 'Returned & deposit released' },
    ],
  });

  const activeBooking = await Booking.create({
    bookingCode: 'RLB-DEMO102',
    product: products[6]._id,
    renter: renters[1]._id,
    owner: owners[2]._id,
    startDate: dayOffset(-1),
    endDate: dayOffset(2),
    totalDays: 4,
    dailyPrice: 1900,
    rentalCost: 7600,
    securityDeposit: 8000,
    platformFee: 380,
    totalAmount: 15980,
    status: 'ACTIVE',
    paymentStatus: 'PAID',
    depositStatus: 'HELD',
    renterNote: 'Need M3 Max for a weekend hackathon demo build.',
    statusHistory: [
      { status: 'PENDING', changedBy: renters[1]._id, note: 'Booking requested' },
      { status: 'ACCEPTED', changedBy: owners[2]._id, note: 'Approved' },
      { status: 'CONFIRMED', changedBy: renters[1]._id, note: 'Paid' },
      { status: 'ACTIVE', changedBy: owners[2]._id, note: 'Handed over' },
    ],
  });

  const acceptedBooking = await Booking.create({
    bookingCode: 'RLB-DEMO103',
    product: products[12]._id,
    renter: renters[2]._id,
    owner: owners[1]._id,
    startDate: dayOffset(4),
    endDate: dayOffset(5),
    totalDays: 2,
    dailyPrice: 950,
    rentalCost: 1900,
    securityDeposit: 3000,
    platformFee: 95,
    totalAmount: 4995,
    status: 'ACCEPTED',
    paymentStatus: 'UNPAID',
    depositStatus: 'NOT_APPLICABLE',
    renterNote: 'Community rooftop acoustic evening.',
    ownerNote: 'Happy to rent! Please complete payment to lock dates.',
    statusHistory: [
      { status: 'PENDING', changedBy: renters[2]._id, note: 'Booking requested' },
      { status: 'ACCEPTED', changedBy: owners[1]._id, note: 'Accepted by owner' },
    ],
  });

  const pendingBooking = await Booking.create({
    bookingCode: 'RLB-DEMO104',
    product: products[3]._id,
    renter: renters[0]._id,
    owner: owners[0]._id,
    startDate: dayOffset(7),
    endDate: dayOffset(9),
    totalDays: 3,
    dailyPrice: 1450,
    rentalCost: 4350,
    securityDeposit: 4500,
    platformFee: 218,
    totalAmount: 9068,
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    renterNote: 'Would like to capture aerial shots at Nandi Hills.',
    statusHistory: [
      { status: 'PENDING', changedBy: renters[0]._id, note: 'Booking requested' },
    ],
  });

  // 5. Seed Payments
  await Payment.create([
    {
      booking: completedBooking1._id,
      renter: renters[0]._id,
      owner: owners[0]._id,
      amount: 10198,
      rentalAmount: 4950,
      depositAmount: 5000,
      platformFee: 248,
      provider: 'local_simulation',
      isSimulated: true,
      razorpayOrderId: 'sim_order_seed_101',
      razorpayPaymentId: 'sim_pay_seed_101',
      status: 'SUCCESS',
      metadata: { bookingCode: completedBooking1.bookingCode },
    },
    {
      booking: activeBooking._id,
      renter: renters[1]._id,
      owner: owners[2]._id,
      amount: 15980,
      rentalAmount: 7600,
      depositAmount: 8000,
      platformFee: 380,
      provider: 'local_simulation',
      isSimulated: true,
      razorpayOrderId: 'sim_order_seed_102',
      razorpayPaymentId: 'sim_pay_seed_102',
      status: 'SUCCESS',
      metadata: { bookingCode: activeBooking.bookingCode },
    },
  ]);

  // 6. Seed Reviews
  await Review.create([
    {
      booking: completedBooking1._id,
      product: products[0]._id,
      reviewer: renters[0]._id,
      reviewee: owners[0]._id,
      reviewType: 'product_and_owner',
      rating: 5,
      comment:
        'Spotless Sony A7 IV kit! Arjun explained every custom dial before pickup and released the deposit right on return.',
    },
    {
      booking: completedBooking1._id,
      product: products[0]._id,
      reviewer: owners[0]._id,
      reviewee: renters[0]._id,
      reviewType: 'renter',
      rating: 5,
      comment:
        'Ananya is a super responsible renter. Returned the camera on time with zero scratches.',
    },
  ]);

  // 7. Seed Conversation & Messages
  const convo = await Conversation.create({
    participants: [renters[0]._id, owners[0]._id],
    product: products[0]._id,
    booking: completedBooking1._id,
    unreadCounts: {
      [String(renters[0]._id)]: 0,
      [String(owners[0]._id)]: 0,
    },
  });

  const msg1 = await Message.create({
    conversation: convo._id,
    sender: renters[0]._id,
    receiver: owners[0]._id,
    content: 'Hi Arjun! Is the Sony A7 IV available with an extra NP-FZ100 battery?',
    readBy: [renters[0]._id, owners[0]._id],
  });

  const msg2 = await Message.create({
    conversation: convo._id,
    sender: owners[0]._id,
    receiver: renters[0]._id,
    content: 'Hey Ananya! Yes, two charged batteries and a 128GB V90 card are packed inside.',
    readBy: [owners[0]._id, renters[0]._id],
  });

  convo.lastMessage = msg2._id;
  convo.lastMessageAt = msg2.createdAt;
  await convo.save();

  // 8. Seed Wishlists
  await Wishlist.create([
    { user: renters[0]._id, product: products[3]._id },
    { user: renters[0]._id, product: products[13]._id },
    { user: renters[1]._id, product: products[8]._id },
  ]);

  // 9. Seed Notifications
  await Notification.create([
    {
      recipient: owners[0]._id,
      sender: renters[0]._id,
      type: 'BOOKING_REQUEST',
      title: 'New Booking Request',
      message: 'Ananya Sharma requested DJI Mini 4 Pro Fly More Combo Drone for 3 days.',
      link: '/dashboard/owner',
      relatedId: pendingBooking._id,
      isRead: false,
    },
    {
      recipient: renters[2]._id,
      sender: owners[1]._id,
      type: 'BOOKING_ACCEPTED',
      title: 'Booking Accepted',
      message: 'Meera Nair accepted your JBL PartyBox 310 request. Complete payment to confirm.',
      link: `/bookings/${acceptedBooking._id}`,
      relatedId: acceptedBooking._id,
      isRead: false,
    },
  ]);

  // 10. Seed Sample Dispute (for Admin demo)
  await Dispute.create({
    disputeCode: 'RLD-DEMO01',
    product: products[9]._id,
    reportType: 'LISTING_REPORT',
    raisedBy: renters[1]._id,
    againstUser: owners[2]._id,
    reason: 'NOT_AS_DESCRIBED',
    description: 'Demo report: Requesting confirmation whether foam cannon attachment is included with Karcher K4.',
    status: 'UNDER_REVIEW',
  });

  // 11. Seed Audit Logs
  await AuditLog.create([
    {
      actor: admin._id,
      actorRole: 'admin',
      action: 'SYSTEM_SEEDED',
      targetType: 'System',
      details: { products: products.length, categories: categoryDocs.length },
      severity: 'INFO',
    },
    {
      actor: renters[0]._id,
      actorRole: 'renter',
      action: 'BOOKING_CREATED',
      targetType: 'Booking',
      targetId: String(pendingBooking._id),
      details: { bookingCode: pendingBooking.bookingCode },
      severity: 'INFO',
    },
  ]);

  return { admin, owners, renters, categories: categoryDocs, products };
};

// Allow running directly via `node seeds/seedData.js`
if (process.argv[1] && process.argv[1].includes('seedData.js')) {
  connectDB()
    .then(async () => {
      const result = await seedDatabase();
      console.log(
        `Seeded RentLoop DB: ${result.products.length} products, ${result.categories.length} categories, 7 users.`
      );
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
