# API Documentation

All success responses return `{ "success": true, "message"?: string, "data": { ... } }`.
All errors return `{ "success": false, "message": string, "errors"?: Record<string, string[]> }`.

Authenticate using either the HTTP-only cookie set on login/register (`ss_session`) or `Authorization: Bearer <token>`.

## Health
- `GET /api/health` — Returns service health, database connection state, transaction support, and payment mode (`demo` or `stripe`).

## Auth & User Account
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password }` — password 8+ chars with letter & number |
| POST | `/api/auth/login` | Public | `{ email, password }` |
| POST | `/api/auth/logout` | Public | Clears HTTP-only session cookie |
| GET | `/api/auth/me` | User | Current authenticated user |
| PATCH | `/api/auth/profile` | User | `{ name?, phone? }` |
| PATCH | `/api/auth/password` | User | `{ currentPassword, newPassword }` |
| GET | `/api/auth/addresses` | User | List saved addresses |
| POST | `/api/auth/addresses` | User | Add delivery address |
| PATCH | `/api/auth/addresses/:addressId` | User | Update address / set default |
| DELETE | `/api/auth/addresses/:addressId` | User | Remove address |
| GET | `/api/auth/wishlist` | User | Populated wishlist |
| POST | `/api/auth/wishlist/:productId` | User | Toggle product in wishlist |

## Products, Categories & Reviews
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/products` | Public | Query: `search`, `category`, `sort`, `minPrice`, `maxPrice`, `featured`, `inStock`, `page`, `limit` |
| GET | `/api/products/:idOrSlug` | Public | Product detail, related products, and reviews |
| GET | `/api/products/:idOrSlug/reviews` | Public | Reviews for product |
| POST | `/api/products/:idOrSlug/reviews` | User | `{ rating: 1..5, title, comment }` — upserts user review & recalculates average rating |
| POST | `/api/products` | Admin | Validated product creation |
| PATCH | `/api/products/:id` | Admin | Update product / stock / visibility |
| DELETE | `/api/products/:id` | Admin | Delete product and associated reviews |
| GET | `/api/categories` | Public | List active categories with product counts (`?all=true` for admin) |
| POST / PATCH / DELETE | `/api/categories[/:id]` | Admin | Category CRUD |

## Coupons
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/api/coupons/validate` | Public | `{ code, subtotal }` preview check |
| GET | `/api/coupons/active` | Public | Active non-expired codes |
| GET / POST / PATCH / DELETE | `/api/coupons[/:id]` | Admin | Full coupon management |

## Orders
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/api/orders` | User | `{ items:[{productId,quantity}], shippingAddress, couponCode?, paymentMethod }` |
| GET | `/api/orders` | User | Own paginated orders (Admins may pass `?scope=all`) |
| GET | `/api/orders/:idOrOrderNumber` | Owner / Admin | Order detail & timeline |
| POST | `/api/orders/:id/cancel` | Owner / Admin | Cancels allowed orders & restores stock |
| PATCH | `/api/orders/:id/status` | Admin | `{ status, note? }` — finalized orders are locked |

## Contact
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/api/contact` | Public | `{ name, email, subject, message }` |
| GET | `/api/contact` | Admin | List submitted messages |
| PATCH | `/api/contact/:id` | Admin | Update status (`NEW`, `READ`, `RESOLVED`) |

## Admin Analytics & Moderation
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/admin/metrics` | Admin | KPI summary (verified paid revenue, gross volume, orders, users, low-stock, AOV) |
| GET | `/api/admin/analytics` | Admin | 30-day sales trend, orders by status, category breakdown, low-stock products, top products |
| GET | `/api/admin/customers` | Admin | Customer directory with order counts & total spend |
| GET | `/api/admin/orders` | Admin | All orders (`?status=` filter) |
| GET | `/api/admin/reviews` | Admin | All reviews for moderation |
| DELETE | `/api/admin/reviews/:id` | Admin | Delete review & recalculate product rating |
