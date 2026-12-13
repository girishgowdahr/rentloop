import { User } from '../models/User.js';
import { env } from './env.js';

const BLOCKED_WEAK_PASSWORDS = new Set([
  'renter@123',
  'owner@123',
  'admin@123',
  'password',
  'password123',
  '123456',
  '12345678',
  'demo1234',
  'changeme',
]);

const isStrongDemoPassword = (password) => {
  if (typeof password !== 'string') return false;
  const trimmed = password.trim();
  if (trimmed.length < 8) return false;
  return !BLOCKED_WEAK_PASSWORDS.has(trimmed.toLowerCase());
};

/**
 * Resolves only explicitly configured renter/owner demo accounts from environment variables.
 * Never configures or creates an admin demo account, and rejects weak/predictable defaults.
 */
export const getConfiguredDemoAccounts = (overrideConfig = null) => {
  const cfg = overrideConfig || env;
  if (!cfg.enableDemoAuth) return [];

  const candidates = [
    {
      label: 'Renter Demo',
      name: 'Ananya Sharma',
      email: String(cfg.demoRenterEmail || '').trim().toLowerCase(),
      password: cfg.demoRenterPassword || '',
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
      label: 'Owner Demo',
      name: 'Arjun Menon',
      email: String(cfg.demoOwnerEmail || '').trim().toLowerCase(),
      password: cfg.demoOwnerPassword || '',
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
  ];

  const valid = [];
  for (const account of candidates) {
    if (!account.email || !account.password) continue;
    if (!isStrongDemoPassword(account.password)) {
      console.warn(
        `Skipping demo initialization for ${account.role}: configured password is too short or uses a known predictable default.`
      );
      continue;
    }
    valid.push(account);
  }
  return valid;
};

/**
 * Non-destructively ensures configured renter/owner demo accounts exist without
 * modifying or deleting any existing users or overwriting existing passwords.
 */
export const ensureDemoUsers = async (overrideConfig = null) => {
  try {
    const accounts = getConfiguredDemoAccounts(overrideConfig);
    if (accounts.length === 0) return { created: 0, skipped: 0 };

    let created = 0;
    let skipped = 0;
    for (const { label: _label, ...userData } of accounts) {
      const exists = await User.exists({ email: userData.email });
      if (exists) {
        skipped += 1;
        continue;
      }
      await User.create(userData);
      created += 1;
    }
    if (created > 0) {
      console.log(`Initialized ${created} missing RentLoop evaluation demo account(s).`);
    }
    return { created, skipped };
  } catch (err) {
    console.warn('Skipping demo user initialization:', err.message);
    return { created: 0, skipped: 0 };
  }
};
