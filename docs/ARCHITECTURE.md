# RentLoop — System Architecture & Module Descriptions

## 1. High-Level System Architecture

```mermaid
flowchart LR
    Client["React 18 + Vite SPA<br/>(Tailwind, Leaflet, Recharts, Socket.IO Client)"]
    API["Express.js REST API<br/>(JWT Auth, RBAC, Multer, Validators)"]
    WS["Socket.IO Server<br/>(JWT Handshake, Room Auth, Presence)"]
    Services["Core Domain Services<br/>(Booking Engine, Recommendations, Payments, Notifications)"]
    DB[("MongoDB 9.0<br/>12 Mongoose Models + 2dsphere/Text Indexes")]
    Ext["External / Optional Services<br/>(Cloudinary, Razorpay Test, OpenStreetMap Tiles)"]

    Client -- "HTTPS / Axios (JWT)" --> API
    Client -- "WSS / Socket.IO (JWT)" --> WS
    API --> Services
    WS --> Services
    Services --> DB
    API -.-> Ext
    Client -. "Map Tiles" .-> Ext
```

---

## 2. Intelligent Booking State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING : Renter submits request (Atomic Lock)
    PENDING --> ACCEPTED : Owner approves
    PENDING --> REJECTED : Owner declines
    PENDING --> CANCELLED : Renter/Owner cancels
    ACCEPTED --> CONFIRMED : Payment verified (Escrow Held)
    ACCEPTED --> CANCELLED : Cancelled before payment
    CONFIRMED --> ACTIVE : Owner hands over item
    CONFIRMED --> CANCELLED : Cancelled / Refunded
    CONFIRMED --> DISPUTED : Dispute raised
    ACTIVE --> COMPLETED : Item returned & Deposit released
    ACTIVE --> DISPUTED : Damage / Late return dispute
    DISPUTED --> COMPLETED : Admin resolves (Release)
    DISPUTED --> CANCELLED : Admin resolves (Refund)
```

---

## 3. Use Case Descriptions

1. **UC-01: User Registration & Role Onboarding**  
   Actor: Visitor. Visitor selects Renter or Owner role, submits credentials, receives signed JWT, and lands on their role-specific dashboard.
2. **UC-02: Geo-Spatial & Multi-Facet Gear Discovery**  
   Actor: Renter. Searches by keyword, category, price range, condition, city, or browser geolocation radius; inspects pins on OpenStreetMap.
3. **UC-03: Conflict-Free Booking Request**  
   Actor: Renter. Picks date range; backend normalizes UTC dates, acquires per-product lock (and MongoDB transaction when replica set is enabled), checks blocking states (`PENDING`, `ACCEPTED`, `CONFIRMED`, `ACTIVE`, `DISPUTED`) and owner-blocked windows, then creates `PENDING` booking.
4. **UC-04: Owner Approval & Escrow Payment**  
   Actor: Owner & Renter. Owner accepts request; Renter initiates order and completes Razorpay Test / Local Simulation checkout, transitioning booking to `CONFIRMED` with deposit status `HELD`.
5. **UC-05: Real-Time Chat & Notifications**  
   Actor: Renter & Owner. Both connect with JWT over Socket.IO, verify conversation membership server-side, exchange persistent messages with typing indicators, and receive live booking notifications.
6. **UC-06: Completion, Mutual Review & Dispute Resolution**  
   Actor: Renter, Owner, Admin. Owner marks rental `COMPLETED`, releasing the deposit. Both parties may submit one review per booking. If an issue arises, either party files a dispute for Admin mediation.

---

## 4. Module Descriptions

- **Authentication & Authorization (`authController.js`, `middleware/auth.js`):** Password hashing with `bcryptjs`, stateless JWT validation, role guards (`authorize('owner', 'admin')`), and token-hashed password reset flow.
- **Product & Discovery (`productController.js`):** Full CRUD, Cloudinary/local Multer image handling, dynamic MongoDB query builder, Haversine distance enrichment, and recently-viewed tracking.
- **Booking Engine (`bookingService.js`, `bookingController.js`):** Enforces overlap prevention, computes `totalDays`, `rentalCost`, 5% `platformFee`, `securityDeposit`, and `totalAmount`, and guards legal state transitions.
- **Payment Gateway (`paymentService.js`, `paymentController.js`):** Wraps Razorpay TEST MODE SDK with HMAC-SHA256 signature verification and falls back transparently to clearly labeled `local_simulation` mode when keys are unconfigured.
- **Recommendation Engine (`recommendationService.js`):** Scores candidate products out of 100 points across Category Affinity (30), Price Compatibility (15), Search Keywords (15), Rating (15), Proximity (15), and Popularity (10).
- **Real-Time Socket Layer (`sockets/socketHandler.js`, `notificationService.js`):** Enforces JWT on Socket.IO handshake, verifies `conversation.participants` before joining/sending, persists messages, tracks online sockets, and emits real-time notifications.
- **Trust, Disputes & Admin Analytics (`disputeController.js`, `adminController.js`, `dashboardController.js`):** Tracks suspicious activity flags, writes immutable `AuditLog` entries, and executes MongoDB aggregation pipelines for Recharts dashboards.
