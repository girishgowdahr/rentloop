import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';

import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { ensureDemoUsers, getConfiguredDemoAccounts } from '../config/ensureDemoUsers.js';

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/rentloop_test_extra';

let app;
let adminToken;
let ownerToken;
let renterToken;
let productId;
let bookingId;
let disputeId;

const futureDay = (daysAhead) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
};

beforeAll(async () => {
  await connectDB(TEST_MONGO_URI);
  await mongoose.connection.db.dropDatabase();
  app = createApp();

  const cat = await Category.create({
    name: 'Tools & Machinery',
    slug: 'tools-machinery',
    icon: 'Wrench',
  });

  await User.create({
    name: 'Admin User',
    email: 'admin.extra@rentloop.demo',
    password: 'Password123',
    role: 'admin',
  });

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin.extra@rentloop.demo',
    password: 'Password123',
  });
  adminToken = adminLogin.body.token;

  const ownerRes = await request(app).post('/api/auth/register').send({
    name: 'Tool Owner',
    email: 'owner.extra@rentloop.demo',
    password: 'Password123',
    role: 'owner',
    city: 'Pune',
  });
  ownerToken = ownerRes.body.token;

  const renterRes = await request(app).post('/api/auth/register').send({
    name: 'Tool Renter',
    email: 'renter.extra@rentloop.demo',
    password: 'Password123',
    role: 'renter',
    city: 'Pune',
  });
  renterToken = renterRes.body.token;

  const prodRes = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({
      title: 'Bosch Cordless Hammer Drill',
      description: 'Heavy duty cordless hammer drill with two batteries',
      categoryId: String(cat._id),
      dailyPrice: 400,
      securityDeposit: 1200,
      address: 'Kothrud',
      city: 'Pune',
      lat: 18.5074,
      lng: 73.8077,
    });
  productId = prodRes.body.product._id;
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('RentLoop Forgot Password, Payment Failure & Dispute Resolution', () => {
  it('1. Supports forgot-password and reset-password workflow', async () => {
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'renter.extra@rentloop.demo' });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.resetTokenPreview).toBeTruthy();

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: forgotRes.body.resetTokenPreview,
        password: 'NewPassword456',
      });
    expect(resetRes.status).toBe(200);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'renter.extra@rentloop.demo',
      password: 'NewPassword456',
    });
    expect(newLogin.status).toBe(200);
    renterToken = newLogin.body.token;
  });

  it('2. Handles simulated payment failure cleanly and allows retry', async () => {
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        productId,
        startDate: futureDay(5),
        endDate: futureDay(6),
      });
    expect(bookRes.status).toBe(201);
    bookingId = bookRes.body.booking._id;

    await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'ACCEPTED' });

    const order1 = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ bookingId });

    const failRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        paymentRecordId: order1.body.paymentId,
        razorpay_order_id: order1.body.order.orderId,
        simulateFailure: true,
      });
    expect(failRes.status).toBe(402);

    // Retry payment and succeed
    const order2 = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ bookingId });
    const okRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        paymentRecordId: order2.body.paymentId,
        razorpay_order_id: order2.body.order.orderId,
        razorpay_payment_id: `sim_pay_${Date.now()}`,
      });
    expect(okRes.status).toBe(200);
    expect(okRes.body.booking.status).toBe('CONFIRMED');
  });

  it('3. Allows renter to raise dispute and admin to resolve with refund', async () => {
    const dispRes = await request(app)
      .post('/api/disputes')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        bookingId,
        reportType: 'BOOKING_DISPUTE',
        reason: 'NOT_AS_DESCRIBED',
        description: 'Charger was missing from the carry case.',
      });
    expect(dispRes.status).toBe(201);
    disputeId = dispRes.body.dispute._id;

    const resolveRes = await request(app)
      .patch(`/api/disputes/${disputeId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'RESOLVED_REFUND',
        resolutionNote: 'Full refund approved by admin',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.dispute.status).toBe('RESOLVED_REFUND');

    const bookingCheck = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${renterToken}`);
    expect(bookingCheck.body.booking.paymentStatus).toBe('REFUNDED');
  });

  it('4. Blocks public admin registration and keeps demo initialization disabled/safe by default', async () => {
    // Public registration must never grant admin role
    const adminRegAttempt = await request(app).post('/api/auth/register').send({
      name: 'Attempted Escalation',
      email: 'escalation.test@rentloop.demo',
      password: 'StrongUser#2026',
      role: 'admin',
      city: 'Bengaluru',
    });
    expect(adminRegAttempt.status).toBe(201);
    expect(adminRegAttempt.body.user.role).toBe('renter');

    // Default env (ENABLE_DEMO_AUTH !== 'true') must not initialize or expose demo accounts
    const defaultInit = await ensureDemoUsers();
    expect(defaultInit).toEqual({ created: 0, skipped: 0 });

    const demoStatus = await request(app).get('/api/auth/demo');
    expect(demoStatus.status).toBe(200);
    expect(demoStatus.body.enabled).toBe(false);
    expect(demoStatus.body.accounts).toEqual([]);

    const disabledDemoLogin = await request(app).post('/api/auth/demo').send({ role: 'renter' });
    expect(disabledDemoLogin.status).toBe(403);

    const adminDemoLogin = await request(app).post('/api/auth/demo').send({ role: 'admin' });
    expect(adminDemoLogin.status).toBe(400);

    // Reject weak/predictable passwords and never emit an admin account
    const weakAccounts = getConfiguredDemoAccounts({
      enableDemoAuth: true,
      demoRenterEmail: 'weak.renter@rentloop.demo',
      demoRenterPassword: 'Renter@123',
      demoOwnerEmail: 'weak.owner@rentloop.demo',
      demoOwnerPassword: 'Owner@123',
    });
    expect(weakAccounts).toEqual([]);
  });

  it('5. Supports idempotent configured demo initialization without overwriting passwords & trimmed login', async () => {
    const customConfig = {
      enableDemoAuth: true,
      demoRenterEmail: 'eval.renter@rentloop.demo',
      demoRenterPassword: 'EvalRenter#9012',
      demoOwnerEmail: 'eval.owner@rentloop.demo',
      demoOwnerPassword: 'EvalOwner#9012',
    };

    const firstInit = await ensureDemoUsers(customConfig);
    expect(firstInit).toEqual({ created: 2, skipped: 0 });

    // Re-running with different password config must be idempotent & never overwrite existing user password
    const secondInit = await ensureDemoUsers({
      ...customConfig,
      demoRenterPassword: 'DifferentPassword#9999',
    });
    expect(secondInit).toEqual({ created: 0, skipped: 2 });

    const loginOk = await request(app).post('/api/auth/login').send({
      email: '  Eval.Renter@RentLoop.Demo  ',
      password: 'EvalRenter#9012',
    });
    expect(loginOk.status).toBe(200);
    expect(loginOk.body.user.email).toBe('eval.renter@rentloop.demo');
    expect(loginOk.body.token).toBeTruthy();

    const loginBad = await request(app).post('/api/auth/login').send({
      email: 'eval.renter@rentloop.demo',
      password: 'WrongPassword',
    });
    expect(loginBad.status).toBe(401);
    expect(loginBad.body.message).toBe('Invalid email or password.');
  });
});
