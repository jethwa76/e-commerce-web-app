# Database Schema (MongoDB / Mongoose)

## Collections & Indexes

### `users`
- `name`, `email` (unique, lowercase, indexed), `password` (bcrypt hash, `select: false`)
- `role`: `'USER' | 'ADMIN'` (indexed)
- `phone`, `addresses[]` (embedded subdocuments with `isDefault`), `wishlist[]` (refs to `Product`)
- `isActive`, `lastLoginAt`, `timestamps`

### `categories`
- `name` (unique), `slug` (unique, indexed), `description`, `image`, `isActive` (indexed), `displayOrder`, `timestamps`

### `products`
- `name`, `slug` (unique, indexed), `description`, `category` (indexed), `brand`
- `price` (indexed), `originalPrice`, `stock` (indexed), `sku` (unique, uppercase)
- `image`, `images[]`, `rating`, `reviewCount`, `featured` (indexed), `isActive` (indexed), `specifications` (Map), `tags[]`, `timestamps`
- Compound & text indexes: text index on `name`, `brand`, `description`, `category`, `tags`; `(category, price)`; `(isActive, createdAt)`.

### `reviews`
- `product` (ref `Product`, indexed), `user` (ref `User`, indexed), `userName`, `rating` (1–5), `title`, `comment`, `verifiedPurchase`, `timestamps`
- Unique compound index: `(product, user)` so each customer leaves one review per product (editable via upsert).

### `coupons`
- `code` (unique, uppercase, indexed), `description`, `type` (`'PERCENT' | 'FIXED'`), `value`, `minOrderAmount`, `maxDiscount`, `usageLimit`, `usedCount`, `expiresAt`, `isActive` (indexed), `timestamps`

### `orders`
- `orderNumber` (unique, indexed), `user` (ref `User`, indexed)
- `items[]`: immutable snapshots (`product`, `name`, `slug`, `sku`, `image`, `quantity`, `unitPrice`, `finalPrice`)
- `shippingAddress`: snapshot at purchase time
- `couponCode`, `totals` (`subtotal`, `shipping`, `tax`, `discount`, `total`)
- `paymentMethod`: `'COD' | 'DEMO_CARD' | 'DEMO_UPI'`
- `paymentStatus`: `'PENDING' | 'DEMO_PAID' | 'PAID' | 'FAILED' | 'REFUNDED'`
- `paymentNote`, `status` (indexed), `cancelReason`, `timeline[]`, `timestamps`
- Indexes: `createdAt desc`, `(user, createdAt desc)`.

### `contactmessages`
- `name`, `email`, `subject`, `message`, `status` (`'NEW' | 'READ' | 'RESOLVED'`, indexed), `timestamps`
