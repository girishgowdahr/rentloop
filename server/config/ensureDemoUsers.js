import { User } from '../models/User.js';

const DEMO_USERS = [
  {
    name: 'Ananya Sharma',
    email: 'ananya@rentloop.demo',
    password: 'Renter@123',
    role: 'renter',
    phone: '+91 99001 22201',
    bio: 'Travel filmmaker and weekend trekker.',
    interests: ['cameras-photography', 'travel-camping'],
    location: {
      address: 'HSR Layout Sector 2',
      city: 'Bengaluru',
      state: 'Karnataka',
      coordinates: { type: 'Point', coordinates: [77.6387, 12.9121] },
    },
  },
  {
    name: 'Arjun Menon',
    email: 'arjun@rentloop.demo',
    password: 'Owner@123',
    role: 'owner',
    phone: '+91 98450 11101',
    bio: 'Commercial photographer & drone pilot sharing cinema-grade camera gear.',
    interests: ['cameras-photography', 'electronics-gadgets'],
    location: {
      address: '100 Feet Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      coordinates: { type: 'Point', coordinates: [77.6408, 12.9784] },
    },
  },
  {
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
  },
];

/**
 * Non-destructively ensures the One-Click Demo login accounts exist without
 * modifying or deleting any existing users or database records.
 */
export const ensureDemoUsers = async () => {
  try {
    let createdCount = 0;
    for (const account of DEMO_USERS) {
      const exists = await User.exists({ email: account.email });
      if (!exists) {
        await User.create(account);
        createdCount += 1;
      }
    }
    if (createdCount > 0) {
      console.log(`Initialized ${createdCount} missing RentLoop demo account(s).`);
    }
  } catch (err) {
    console.warn('Skipping demo user initialization:', err.message);
  }
};
