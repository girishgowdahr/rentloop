# RentLoop — Setup & Installation Guide

## Prerequisites
- **Node.js** v18+ (tested on Node v24.21.0)
- **npm** v9+
- **MongoDB** Community Server (local `mongod` on port `27017` or MongoDB Atlas URI)

## 1. Environment Configuration
Copy `.env.example` to `server/.env` (or configure environment variables directly):
```bash
cp .env.example server/.env
```
Key variables:
- `MONGO_URI=mongodb://127.0.0.1:27017/rentloop` (append `?replicaSet=rs0` if running a MongoDB replica set for native multi-document transactions; standalone MongoDB automatically uses RentLoop's per-product mutex fallback).
- `JWT_SECRET` — Strong random string.
- `CLOUDINARY_*` — Optional. If omitted, image uploads persist locally in `server/uploads/`.
- `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` — Optional Test Mode keys. If omitted, RentLoop uses clearly labeled **Local Simulation Mode**.

## 2. Install Dependencies
```bash
npm run install:all
```

## 3. Seed Demo Data
Ensure MongoDB is running, then run:
```bash
npm run seed
```
This populates 8 categories, 16 listings, 7 demo users, sample bookings, reviews, messages, notifications, and audit logs.

### Demo Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@rentloop.demo` | `Admin@123` |
| **Owner** | `arjun@rentloop.demo` | `Owner@123` |
| **Owner** | `meera@rentloop.demo` | `Owner@123` |
| **Renter** | `ananya@rentloop.demo` | `Renter@123` |
| **Renter** | `karthik@rentloop.demo` | `Renter@123` |

## 4. Run Application
Terminal 1 (Backend):
```bash
npm run dev:server
```
Terminal 2 (Frontend):
```bash
npm run dev:client
```
Open `http://localhost:5173`.

## 5. Run Automated Tests
```bash
npm test
```
