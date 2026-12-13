import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logAudit } from '../utils/audit.js';
import { persistUploadedFiles } from '../middleware/upload.js';
import { getConfiguredDemoAccounts } from '../config/ensureDemoUsers.js';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpire,
  });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  avatar: user.avatar,
  bio: user.bio,
  location: user.location,
  interests: user.interests,
  ratingAverage: user.ratingAverage,
  ratingCount: user.ratingCount,
  isVerified: user.isVerified,
  isSuspended: user.isSuspended,
  isOnline: user.isOnline,
  createdAt: user.createdAt,
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, city, address, lat, lng, interests } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  // Only allow renter or owner on public registration; admin cannot self-register
  const safeRole = role === 'owner' ? 'owner' : 'renter';

  const parsedLng = lng !== undefined && lng !== '' ? Number(lng) : 77.5946;
  const parsedLat = lat !== undefined && lat !== '' ? Number(lat) : 12.9716;

  const user = await User.create({
    name: String(name || '').trim(),
    email: normalizedEmail,
    password,
    role: safeRole,
    phone: phone || '',
    interests: Array.isArray(interests) ? interests : [],
    location: {
      address: address || '',
      city: city || 'Bengaluru',
      state: 'Karnataka',
      coordinates: {
        type: 'Point',
        coordinates: [parsedLng, parsedLat],
      },
    },
  });

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    targetType: 'User',
    targetId: user._id,
    details: { email: user.email, role: user.role },
    ipAddress: req.ip,
  });

  const token = signToken(user);
  res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    throw new AppError('Please provide email and password.', 400);
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.isSuspended) {
    throw new AppError('Your account has been suspended by an administrator.', 403);
  }

  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    targetType: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  const token = signToken(user);
  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const getDemoAuthStatus = asyncHandler(async (_req, res) => {
  const configured = getConfiguredDemoAccounts();
  if (configured.length === 0) {
    return res.json({
      success: true,
      enabled: false,
      accounts: [],
    });
  }

  const emails = configured.map((acc) => acc.email);
  const activeUsers = await User.find({
    email: { $in: emails },
    isSuspended: false,
  }).select('email role');

  const activeByEmail = new Map(activeUsers.map((u) => [u.email, u.role]));
  const available = configured
    .filter((acc) => activeByEmail.get(acc.email) === acc.role)
    .map((acc) => ({ role: acc.role, label: acc.label }));

  res.json({
    success: true,
    enabled: available.length > 0,
    accounts: available,
  });
});

export const loginDemo = asyncHandler(async (req, res) => {
  const requestedRole = String(req.body?.role || '').trim().toLowerCase();
  if (requestedRole !== 'renter' && requestedRole !== 'owner') {
    throw new AppError('Demo authentication is only permitted for renter or owner roles.', 403);
  }

  const configured = getConfiguredDemoAccounts().find((acc) => acc.role === requestedRole);
  if (!configured) {
    throw new AppError('Demo authentication is disabled or not configured.', 403);
  }

  const user = await User.findOne({ email: configured.email }).select('+password');
  if (!user || user.role !== requestedRole || !(await user.matchPassword(configured.password))) {
    throw new AppError('Demo account is unavailable or credentials do not match.', 401);
  }

  if (user.isSuspended) {
    throw new AppError('Your account has been suspended by an administrator.', 403);
  }

  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_DEMO_LOGIN',
    targetType: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  const token = signToken(user);
  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    'recentlyViewed.product',
    'title slug dailyPrice images pickupLocation.city ratingAverage categorySlug'
  );
  res.json({
    success: true,
    user,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, bio, city, address, state, lat, lng, interests } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) throw new AppError('User not found.', 404);

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (bio !== undefined) user.bio = bio;
  if (Array.isArray(interests)) user.interests = interests;

  if (req.file) {
    const uploaded = await persistUploadedFiles([req.file], req);
    if (uploaded[0]) user.avatar = uploaded[0].url;
  }

  if (city || address || state || (lat !== undefined && lng !== undefined)) {
    user.location = {
      address: address ?? user.location?.address ?? '',
      city: city ?? user.location?.city ?? 'Bengaluru',
      state: state ?? user.location?.state ?? 'Karnataka',
      coordinates: {
        type: 'Point',
        coordinates:
          lat !== undefined && lng !== undefined
            ? [Number(lng), Number(lat)]
            : user.location?.coordinates?.coordinates || [77.5946, 12.9716],
      },
    };
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(user),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!normalizedEmail) throw new AppError('Email is required.', 400);

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    // Generic response for security, unless in development/test preview
    return res.json({
      success: true,
      message: 'If an account exists for this email, a reset token has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpire = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
  await user.save({ validateBeforeSave: false });

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'PASSWORD_RESET_REQUESTED',
    targetType: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Password reset token generated (valid for 30 minutes).',
    // Exposed only in non-production academic/dev environment so users can test the workflow without SMTP
    ...(env.nodeEnv !== 'production' ? { resetTokenPreview: rawToken } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    throw new AppError('Reset token and new password are required.', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters.', 400);
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: new Date() },
  }).select('+password');

  if (!user) {
    throw new AppError('Invalid or expired password reset token.', 400);
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'PASSWORD_RESET_COMPLETED',
    targetType: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      isOnline: false,
      lastSeen: new Date(),
    });
  }
  res.json({ success: true, message: 'Logged out successfully.' });
});
