# RentLoop — Project Overview (MCA Full-Stack PBL)

**Full Academic Title:**  
*RentLoop: Design and Development of a Real-Time Peer-to-Peer Rental Marketplace with Intelligent Booking and Trust Management*

---

## 1. Abstract

RentLoop is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) peer-to-peer rental marketplace enabling individuals to list underutilized physical assets—such as DSLR cameras, creator laptops, power tools, event audio equipment, and camping gear—and rent them safely from verified peers nearby. Unlike conventional classifieds or e-commerce platforms, RentLoop enforces server-side atomic conflict-free date reservations, role-based access control (Renter, Owner, Admin), authenticated Socket.IO real-time messaging and notifications, OpenStreetMap-based geospatial discovery, a multi-factor recommendation engine, test-mode payment verification with escrow deposit tracking, and an end-to-end trust and dispute management lifecycle.

---

## 2. Introduction

Modern consumers frequently purchase expensive equipment—cameras, drones, projectors, specialized power tools, or expedition tents—for short-term projects or occasional weekend trips. At the same time, owners of such equipment leave high-value assets idle for most of the year. RentLoop bridges this gap with a trust-first circular economy platform that replaces informal social-media borrowing with structured date availability, clear pricing breakdowns, refundable security deposits, real-time owner-renter negotiation, and mutual post-rental reviews.

---

## 3. Problem Statement

Existing peer-to-peer rental channels (classifieds, chat groups, and informal directories) suffer from five major technical and operational failures:
1. **Double-Booking Race Conditions:** Lack of server-side date locking allows two renters to request overlapping dates simultaneously.
2. **Unverified Trust & Accountability:** No link between completed rentals and reviews, allowing fake feedback or unmediated disputes.
3. **Fragmented Communication:** Renters and owners switch to external messaging apps without listing or booking context.
4. **Poor Spatial Discovery:** Users cannot easily filter rentals by geographic distance or inspect pickup points on an open map.
5. **Opaque Pricing & Deposit Handling:** No standardized breakdown of daily rate, platform fee, and refundable security deposit.

---

## 4. Objectives

- Design a scalable, modular MERN monorepo with clear separation of concerns (`client/`, `server/`, `docs/`).
- Implement JWT authentication and strict role-based authorization across **Renter**, **Owner**, and **Admin** roles.
- Engineer an intelligent booking engine with UTC day normalization, overlapping-date rejection, and atomic reservation locking.
- Deliver authenticated Socket.IO real-time 1-to-1 chat, online/offline presence, typing indicators, and persistent notifications.
- Integrate Razorpay Test Mode with a clearly labeled Local Development Simulation fallback when API credentials are absent.
- Provide Leaflet + OpenStreetMap geospatial discovery with Haversine distance calculation and browser geolocation.
- Build a multi-factor algorithmic recommendation engine requiring zero paid AI keys (with optional configurable provider support).
- Deliver live database-backed dashboards with Recharts analytics for Renters, Owners, and Admins.

---

## 5. Existing System vs. Proposed System

| Dimension | Existing Informal / Classifieds Systems | Proposed RentLoop System |
| :--- | :--- | :--- |
| **Availability Management** | Manual spreadsheets or verbal confirmation | Automated backend calendar & atomic date locking |
| **Concurrency Safety** | Vulnerable to simultaneous booking races | Per-product mutex lock + MongoDB session/transaction |
| **Communication** | External phone/SMS without audit trail | Authenticated Socket.IO rooms persisted in MongoDB |
| **Trust & Reviews** | Open anonymous comments | Reviews strictly gated to `COMPLETED` bookings, 1 per party |
| **Location Discovery** | Static city text labels | Geospatial 2dsphere coordinates + Leaflet + OpenStreetMap |
| **Dispute Resolution** | None | Structured dispute tickets + Admin refund/release resolution |

---

## 6. Functional & Non-Functional Requirements

### Functional Requirements
- **FR1:** User registration, login, JWT session validation, profile editing, and forgot/reset password workflow.
- **FR2:** Full Owner Product CRUD with multi-image upload (Cloudinary or local fallback), pricing, security deposit, and date blocking.
- **FR3:** Backend-powered search, multi-facet filtering, sorting, pagination, wishlist, and recently viewed tracking.
- **FR4:** Real-time date availability check, booking state machine (`PENDING → ACCEPTED → CONFIRMED → ACTIVE → COMPLETED`, plus `REJECTED`, `CANCELLED`, `DISPUTED`), and overlap prevention.
- **FR5:** Authenticated Socket.IO chat with read receipts and real-time notifications.
- **FR6:** Test-mode payment order creation, signature verification, and transaction tracking.
- **FR7:** Mutual review submission, listing/user reporting, dispute escalation, and admin resolution.
- **FR8:** Role-specific dashboards backed by MongoDB aggregation pipelines.

### Non-Functional Requirements
- **Security:** `bcryptjs` password hashing, `helmet` HTTP headers, JWT verification on REST and Socket.IO handshakes, server-side participant verification, rate limiting.
- **Reliability:** Graceful degradation for optional external keys (Cloudinary, Razorpay, AI provider).
- **Performance:** Compound MongoDB indexes (`2dsphere`, `text`, booking overlap index) and paginated REST queries.
- **Usability:** Responsive Tailwind CSS interface with clear status badges and error messaging.

---

## 7. Future Enhancements

- Integration with Aadhaar/DigiLocker KYC verification APIs for government ID checks.
- Automated scheduled cron reminders for upcoming pickup and return deadlines.
- Native mobile push notifications via Firebase Cloud Messaging (FCM).
- Damage insurance add-on integration and automated late-fee calculation.

---

## 8. Conclusion

RentLoop demonstrates how modern MERN architecture, real-time WebSockets, geospatial indexing, and transactional/atomic reservation controls combine to solve real-world trust and concurrency challenges in peer-to-peer commerce.
