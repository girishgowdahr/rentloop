# RentLoop

> **RentLoop: Design and Development of a Real-Time Peer-to-Peer Rental Marketplace with Intelligent Booking and Trust Management**

A complete, full-stack **MERN** peer-to-peer rental marketplace featuring conflict-free atomic date reservations, Socket.IO real-time messaging & notifications, OpenStreetMap geospatial discovery, multi-factor smart recommendations, Razorpay Test Mode (with Local Simulation fallback), and live Recharts analytics dashboards for Renters, Owners, and Admins.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts, Lucide React, Leaflet + OpenStreetMap
- **Backend:** Node.js, Express.js, Mongoose, Socket.IO, JWT, bcryptjs, Multer, Cloudinary (optional), Razorpay Test SDK (optional)
- **Database:** MongoDB (12 normalized collections with `2dsphere`, `text`, and uniqueness indexes)
- **Testing:** Vitest, Supertest, Socket.IO Client

## Quick Start
1. Install dependencies: `npm run install:all`
2. Configure environment variables using `.env.example`
3. Seed demo data: `npm run seed`
4. Start backend: `npm run dev:server` (port `5000`)
5. Start frontend: `npm run dev:client` (port `5173`)
6. Run automated tests: `npm test`

## Demo Accounts
- **Admin:** `admin@rentloop.demo` / `Admin@123`
- **Owner:** `arjun@rentloop.demo` / `Owner@123`
- **Renter:** `ananya@rentloop.demo` / `Renter@123`

## Documentation
See the `docs/` directory:
- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Setup Guide](docs/SETUP_GUIDE.md)
- [User Guide](docs/USER_GUIDE.md)
- [Testing Report](docs/TESTING_REPORT.md)
