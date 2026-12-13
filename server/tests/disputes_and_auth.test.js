import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';

import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { ensureDemoUsers } from '../config/ensureDemoUsers.js';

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

  it('4. Ensures demo users non-destructively and supports trimmed mixed-case email login', async () => {
    await ensureDemoUsers();
    // Re-running must be idempotent and preserve existing users
    await ensureDemoUsers();

    const demoLogin = await request(app).post('/api/auth/login').send({
      email: '  AnAnYa@RentLoop.Demo  ',
      password: 'Renter@123',
    });
    expect(demoLogin.status).toBe(200);
    expect(demoLogin.body.success).toBe(true);
    expect(demoLogin.body.user.email).toBe('ananya@rentloop.demo');
    expect(demoLogin.body.token).toBeTruthy();

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'ananya@rentloop.demo',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.message).toBe('Invalid email or password.');
  });
});
