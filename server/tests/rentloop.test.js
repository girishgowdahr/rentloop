import http from 'http';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import { io as ioc } from 'socket.io-client';

process.env.NODE_ENV = 'test';

import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import { registerSocketHandlers } from '../sockets/socketHandler.js';
import { setSocketIO } from '../services/notificationService.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/rentloop_test';

let app;
let httpServer;
let ioServer;
let serverUrl;

let adminToken;
let ownerToken;
let renterToken;
let otherRenterToken;

let ownerId;
let renterId;
let otherRenterId;
let categoryId;
let createdProductId;
let bookingId;
let conversationId;

const futureDay = (daysAhead) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
};

beforeAll(async () => {
  await connectDB(TEST_MONGO_URI);
  await mongoose.connection.db.dropDatabase();

  app = createApp();
  httpServer = http.createServer(app);
  ioServer = new SocketIOServer(httpServer, { cors: { origin: '*' } });
  setSocketIO(ioServer);
  registerSocketHandlers(ioServer);

  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => {
      const { port } = httpServer.address();
      serverUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  const cat = await Category.create({
    name: 'Cameras & Photography',
    slug: 'cameras-photography',
    description: 'Cameras and lenses',
    icon: 'Camera',
  });
  categoryId = String(cat._id);

  await User.create({
    name: 'Test Admin',
    email: 'admin.test@rentloop.demo',
    password: 'Password123',
    role: 'admin',
  });
});

afterAll(async () => {
  if (ioServer) ioServer.close();
  if (httpServer) await new Promise((r) => httpServer.close(r));
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('RentLoop Full-Stack Backend & Real-Time Suite', () => {
  it('1. Registers owner and renter accounts cleanly', async () => {
    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Owner Test',
      email: 'owner.test@rentloop.demo',
      password: 'Password123',
      role: 'owner',
      city: 'Bengaluru',
    });
    expect(ownerRes.status).toBe(201);
    expect(ownerRes.body.user.role).toBe('owner');
    ownerToken = ownerRes.body.token;
    ownerId = ownerRes.body.user._id;

    const renterRes = await request(app).post('/api/auth/register').send({
      name: 'Renter Test',
      email: 'renter.test@rentloop.demo',
      password: 'Password123',
      role: 'renter',
      city: 'Bengaluru',
    });
    expect(renterRes.status).toBe(201);
    expect(renterRes.body.user.role).toBe('renter');
    renterToken = renterRes.body.token;
    renterId = renterRes.body.user._id;

    const secondRenter = await request(app).post('/api/auth/register').send({
      name: 'Second Renter',
      email: 'renter2.test@rentloop.demo',
      password: 'Password123',
      role: 'renter',
    });
    expect(secondRenter.status).toBe(201);
    otherRenterToken = secondRenter.body.token;
    otherRenterId = secondRenter.body.user._id;
  });

  it('2. Authenticates users on login and rejects invalid passwords', async () => {
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'owner.test@rentloop.demo',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin.test@rentloop.demo',
      password: 'Password123',
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('admin');
    adminToken = adminLogin.body.token;
  });

  it('3. Enforces JWT authentication and role-based access control', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const renterAdminAccess = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${renterToken}`);
    expect(renterAdminAccess.status).toBe(403);

    const renterCreateProduct = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        title: 'Unauthorized Camera',
        description: 'Should be rejected for renter role',
        categorySlug: 'cameras-photography',
        dailyPrice: 1000,
      });
    expect(renterCreateProduct.status).toBe(403);

    const adminAccess = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminAccess.status).toBe(200);
  });

  it('4. Allows owner to create, update, search, and delete products', async () => {
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Sony A7 III Mirrorless Camera',
        description: 'Full frame camera with 28-70mm lens in pristine condition',
        categoryId,
        brand: 'Sony',
        condition: 'Like New',
        dailyPrice: 1500,
        securityDeposit: 4000,
        address: 'Indiranagar',
        city: 'Bengaluru',
        lat: 12.9784,
        lng: 77.6408,
      });
    expect(createRes.status).toBe(201);
    createdProductId = createRes.body.product._id;

    // Update product
    const updateRes = await request(app)
      .put(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ dailyPrice: 1600 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.product.dailyPrice).toBe(1600);

    // Search product via backend query
    const searchRes = await request(app).get('/api/products').query({
      q: 'Sony A7 III',
      category: 'cameras-photography',
      minPrice: 1000,
      maxPrice: 2000,
    });
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.products.length).toBe(1);
    expect(searchRes.body.products[0]._id).toBe(createdProductId);

    // Create and delete a temporary product
    const tempRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Temp Tripod Listing',
        description: 'Temporary tripod listing for delete test',
        categoryId,
        dailyPrice: 250,
        securityDeposit: 500,
        address: 'MG Road',
        city: 'Bengaluru',
      });
    expect(tempRes.status).toBe(201);

    const delRes = await request(app)
      .delete(`/api/products/${tempRes.body.product._id}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delRes.status).toBe(200);
  });

  it('5. Checks availability, prevents overlapping bookings, and handles concurrent requests atomically', async () => {
    const start1 = futureDay(10);
    const end1 = futureDay(12);

    const availRes = await request(app)
      .post('/api/bookings/check-availability')
      .send({ productId: createdProductId, startDate: start1, endDate: end1 });
    expect(availRes.status).toBe(200);
    expect(availRes.body.available).toBe(true);
    expect(availRes.body.pricing.totalDays).toBe(3);

    // Concurrent booking race: two renters request overlapping dates simultaneously
    const [reqA, reqB] = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${renterToken}`)
        .send({ productId: createdProductId, startDate: start1, endDate: end1 }),
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${otherRenterToken}`)
        .send({ productId: createdProductId, startDate: start1, endDate: end1 }),
    ]);

    const statuses = [reqA.status, reqB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winner = reqA.status === 201 ? reqA : reqB;
    bookingId = winner.body.booking._id;
    const winnerToken = reqA.status === 201 ? renterToken : otherRenterToken;

    // Explicit overlapping check on partial overlap
    const overlapRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({
        productId: createdProductId,
        startDate: futureDay(11),
        endDate: futureDay(14),
      });
    expect(overlapRes.status).toBe(409);

    // Ensure winner token is kept as renterToken for subsequent lifecycle steps
    if (reqB.status === 201) {
      renterToken = otherRenterToken;
      renterId = otherRenterId;
    }
  });

  it('6. Executes full booking approval, payment verification, completion, and review uniqueness', async () => {
    // Review before completion must fail
    const earlyReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ bookingId, rating: 5, comment: 'Too early!' });
    expect(earlyReview.status).toBe(400);

    // Owner accepts booking
    const acceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'ACCEPTED', note: 'Approved' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.booking.status).toBe('ACCEPTED');

    // Create payment order (local simulation in test env)
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ bookingId });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order.orderId).toBeTruthy();

    // Verify payment
    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        paymentRecordId: orderRes.body.paymentId,
        razorpay_order_id: orderRes.body.order.orderId,
        razorpay_payment_id: `sim_pay_${Date.now()}`,
        razorpay_signature: 'sim_sig',
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.booking.status).toBe('CONFIRMED');
    expect(verifyRes.body.booking.paymentStatus).toBe('PAID');

    // Owner starts and completes rental
    const activeRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'ACTIVE' });
    expect(activeRes.status).toBe(200);

    const completeRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'COMPLETED' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.booking.depositStatus).toBe('RELEASED');

    // Renter submits review
    const reviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ bookingId, rating: 5, comment: 'Great camera and smooth handover!' });
    expect(reviewRes.status).toBe(201);

    // Duplicate review for same booking must fail
    const dupReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ bookingId, rating: 4, comment: 'Duplicate attempt' });
    expect(dupReview.status).toBe(409);
  });

  it('7. Enforces Socket.IO JWT auth and conversation message authorization', async () => {
    // Reject unauthenticated socket connection
    await expect(
      new Promise((resolve, reject) => {
        const badSocket = ioc(serverUrl, { transports: ['websocket'], reconnection: false });
        badSocket.on('connect', () => {
          badSocket.disconnect();
          reject(new Error('Should not connect without token'));
        });
        badSocket.on('connect_error', (err) => {
          badSocket.disconnect();
          resolve(err.message);
        });
      })
    ).resolves.toMatch(/Authentication error/i);

    // Create conversation between renter and owner
    const convRes = await request(app)
      .post('/api/chat/conversations')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ participantId: ownerId, productId: createdProductId });
    expect(convRes.status).toBe(200);
    conversationId = convRes.body.conversation._id;

    // Non-participant must be rejected from reading REST messages
    const outsiderToken =
      renterId === otherRenterId ? null : otherRenterToken;
    if (outsiderToken) {
      const unauthMsgs = await request(app)
        .get(`/api/chat/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${outsiderToken}`);
      expect(unauthMsgs.status).toBe(403);
    }

    // Authenticated sockets connect, join room, and exchange real-time message
    const ownerSocket = ioc(serverUrl, {
      auth: { token: ownerToken },
      transports: ['websocket'],
    });
    const renterSocket = ioc(serverUrl, {
      auth: { token: renterToken },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise((r) => ownerSocket.on('connect', r)),
      new Promise((r) => renterSocket.on('connect', r)),
    ]);

    // Unauthorized socket cannot join room
    if (outsiderToken) {
      const outsiderSocket = ioc(serverUrl, {
        auth: { token: outsiderToken },
        transports: ['websocket'],
      });
      await new Promise((r) => outsiderSocket.on('connect', r));
      const joinAck = await new Promise((resolve) => {
        outsiderSocket.emit('chat:join', { conversationId }, resolve);
      });
      expect(joinAck.ok).toBe(false);
      outsiderSocket.disconnect();
    }

    await new Promise((resolve) =>
      ownerSocket.emit('chat:join', { conversationId }, resolve)
    );
    await new Promise((resolve) =>
      renterSocket.emit('chat:join', { conversationId }, resolve)
    );

    const receivedPromise = new Promise((resolve) => {
      ownerSocket.on('chat:message', (payload) => resolve(payload));
    });

    const sendAck = await new Promise((resolve) => {
      renterSocket.emit(
        'chat:send',
        { conversationId, content: 'Hello via Socket.IO real-time!' },
        resolve
      );
    });
    expect(sendAck.ok).toBe(true);

    const received = await receivedPromise;
    expect(received.message.content).toBe('Hello via Socket.IO real-time!');

    ownerSocket.disconnect();
    renterSocket.disconnect();
  });
});
