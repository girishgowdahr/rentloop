# RentLoop — REST API & Socket.IO Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication Header:** `Authorization: Bearer <JWT_TOKEN>`

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new `renter` or `owner` account |
| `POST` | `/auth/login` | Public | Authenticate user and receive JWT |
| `POST` | `/auth/logout` | Protected | Mark user offline |
| `GET` | `/auth/me` | Protected | Fetch current user profile + recently viewed items |
| `PUT` | `/auth/profile` | Protected | Update profile, interests, avatar, and coordinates |
| `POST` | `/auth/forgot-password` | Public | Generate 30-min reset token |
| `POST` | `/auth/reset-password` | Public | Reset password using token |

## 2. Categories & Products (`/api/categories`, `/api/products`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/categories` | Public | List active categories with product counts |
| `POST` | `/categories` | Admin | Create new category |
| `PUT` | `/categories/:id` | Admin | Update category |
| `DELETE` | `/categories/:id` | Admin | Delete unused category |
| `GET` | `/products` | Optional | Search & filter (`q`, `category`, `minPrice`, `maxPrice`, `city`, `condition`, `lat`, `lng`, `radiusKm`, `sort`, `page`, `limit`) |
| `GET` | `/products/featured` | Public | Fetch featured listings |
| `GET` | `/products/recommendations` | Optional | Multi-factor personalized recommendations |
| `GET` | `/products/my/listings` | Owner/Admin | Get current owner's listings |
| `GET` | `/products/:id` | Optional | Product detail, booked ranges, and related items |
| `POST` | `/products` | Owner/Admin | Create listing (supports multipart image upload) |
| `PUT` | `/products/:id` | Owner/Admin | Update listing |
| `DELETE` | `/products/:id` | Owner/Admin | Delete listing (blocked if active rentals exist) |
| `POST` | `/products/:id/block-dates` | Owner/Admin | Block calendar dates manually |

## 3. Intelligent Booking Engine (`/api/bookings`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/bookings/check-availability` | Public | Check overlap & calculate pricing breakdown |
| `GET` | `/bookings` | Protected | List bookings (`?roleView=owner|renter&status=...`) |
| `POST` | `/bookings` | Protected | Atomically create booking request (`409` on overlap) |
| `GET` | `/bookings/:id` | Participant/Admin | View booking details & audit timeline |
| `PATCH` | `/bookings/:id/status` | Participant/Admin | Transition status (`ACCEPTED`, `REJECTED`, `ACTIVE`, `COMPLETED`, `CANCELLED`) |

## 4. Payments (`/api/payments`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/payments` | Protected | View payment transaction history |
| `POST` | `/payments/create-order` | Renter | Create Razorpay Test / Local Simulation order |
| `POST` | `/payments/verify` | Renter | Verify payment signature & confirm booking |

## 5. Chat, Notifications, Reviews, Wishlist, Disputes

| Group | Endpoints |
| :--- | :--- |
| **Chat** | `GET /chat/conversations`, `POST /chat/conversations`, `GET /chat/conversations/:id/messages`, `POST /chat/conversations/:id/messages` |
| **Notifications** | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| **Reviews** | `POST /reviews` (COMPLETED only, 1 per party), `GET /reviews/product/:productId`, `GET /reviews/user/:userId` |
| **Wishlist** | `GET /wishlist`, `POST /wishlist/toggle/:productId` |
| **Disputes** | `GET /disputes`, `POST /disputes`, `PATCH /disputes/:id/resolve` (Admin) |
| **Dashboards** | `GET /dashboard/renter`, `GET /dashboard/owner` |
| **Admin** | `GET /admin/overview`, `GET /admin/users`, `PATCH /admin/users/:id/toggle-suspension`, `GET /admin/listings`, `PATCH /admin/listings/:id/moderate`, `GET /admin/bookings`, `GET /admin/payments`, `GET /admin/audit-logs` |

---

## 6. Socket.IO Real-Time Events

- **Handshake Auth:** Client supplies `{ auth: { token: "<JWT>" } }`. Unauthenticated sockets are rejected.
- **Client → Server:**
  - `chat:join` (`{ conversationId }`, verifies participant membership)
  - `chat:leave` (`{ conversationId }`)
  - `chat:typing` (`{ conversationId, isTyping }`)
  - `chat:send` (`{ conversationId, content }`)
  - `chat:mark_read` (`{ conversationId }`)
- **Server → Client:**
  - `chat:message`, `chat:typing`, `chat:messages_read`, `chat:conversation_updated`
  - `notification:new`, `booking:updated`, `user:presence`
