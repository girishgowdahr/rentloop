# RentLoop — Database Schema Design

RentLoop uses **12 Mongoose schemas** in MongoDB with relational `ObjectId` references, compound indexes, `2dsphere` geospatial indexes, and uniqueness constraints.

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Product : owns
    Category ||--o{ Product : categorizes
    User ||--o{ Booking : books
    Product ||--o{ Booking : reserved_in
    Booking ||--o| Payment : paid_via
    Booking ||--o{ Review : receives
    Booking ||--o{ Dispute : escalates_to
    User ||--o{ Wishlist : saves
    Product ||--o{ Wishlist : saved_in
    User ||--o{ Conversation : participates
    Conversation ||--o{ Message : contains
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : triggers
```

## Model Specifications

| Collection | Key Fields | Constraints & Indexes |
| :--- | :--- | :--- |
| **User** | `name`, `email`, `password`, `role` (`renter`/`owner`/`admin`), `location.coordinates`, `interests`, `searchHistory`, `recentlyViewed`, `suspiciousActivityFlags`, `isSuspended` | `email` unique; `location.coordinates` `2dsphere`; password hashed via `bcryptjs` |
| **Category** | `name`, `slug`, `description`, `icon`, `isActive` | `name` unique; `slug` unique |
| **Product** | `title`, `slug`, `description`, `category`, `categorySlug`, `brand`, `condition`, `dailyPrice`, `securityDeposit`, `images`, `pickupLocation`, `owner`, `isAvailable`, `unavailableDates`, `listingStatus`, `isFeatured` | `slug` unique; `pickupLocation.coordinates` `2dsphere`; text index on `title`, `description`, `brand`, `city` |
| **Booking** | `bookingCode`, `product`, `renter`, `owner`, `startDate`, `endDate`, `totalDays`, `rentalCost`, `securityDeposit`, `platformFee`, `totalAmount`, `status`, `paymentStatus`, `depositStatus`, `statusHistory` | `bookingCode` unique; compound index `{ product, status, startDate, endDate }` |
| **Payment** | `booking`, `renter`, `owner`, `amount`, `rentalAmount`, `depositAmount`, `provider` (`razorpay_test`/`local_simulation`), `isSimulated`, `razorpayOrderId`, `razorpayPaymentId`, `status`, `refundAmount` | Indexed on `booking`, `razorpayOrderId`, `status` |
| **Conversation** | `participants[]`, `product`, `booking`, `lastMessage`, `unreadCounts` | Compound index `{ participants, product }` |
| **Message** | `conversation`, `sender`, `receiver`, `content`, `messageType`, `readBy[]`, `readAt` | Index `{ conversation, createdAt }` |
| **Review** | `booking`, `product`, `reviewer`, `reviewee`, `reviewType`, `rating`, `comment` | Unique index `{ booking, reviewer, reviewType }` preventing duplicate reviews |
| **Wishlist** | `user`, `product` | Unique index `{ user, product }` |
| **Notification** | `recipient`, `sender`, `type`, `title`, `message`, `link`, `isRead` | Index `{ recipient, isRead, createdAt }` |
| **Dispute** | `disputeCode`, `booking`, `product`, `reportType`, `raisedBy`, `againstUser`, `reason`, `status`, `resolutionNote`, `resolvedBy` | `disputeCode` unique; indexed on `status` |
| **AuditLog** | `actor`, `actorRole`, `action`, `targetType`, `targetId`, `details`, `severity` | Index `{ createdAt: -1 }` |
