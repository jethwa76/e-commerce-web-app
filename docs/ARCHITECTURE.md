# Architecture

```text
React 18 + Vite + Tailwind CSS v4 (frontend/)
        │  Axios client (withCredentials + Bearer token)
        ▼
Express 4 REST API (backend/src/app.js)
        ├── Security: Helmet, CORS, rate-limit, cookie-parser, body limits, NoSQL key sanitizer
        ├── Auth & RBAC: HTTP-only JWT cookie OR Authorization Bearer token → server user lookup
        ├── Validation: Zod schemas (backend/src/validators/schemas.js)
        ├── Domain Services: trusted server-side pricing, coupon math, order number generator
        └── Centralized Error Handler: Zod, CastError, Duplicate Key (11000), JWT, Operational Errors
        │
        ▼
Mongoose 8 Models → MongoDB Atlas (replica set transactions) or standalone MongoDB (atomic fallback)
```

## Key Design Decisions

1. **Server-Derived Pricing & Stock Integrity:** Order creation re-reads every product from MongoDB, merges duplicate cart lines, validates coupon rules, computes subtotal/discount/shipping/tax/total on the server, and decrements inventory atomically.
2. **Transaction Compatibility:** On startup `config/db.js` detects whether the MongoDB server is a replica set / mongos (`hello` command). On Atlas / replica sets, orders run inside a Mongoose multi-document transaction; on standalone local MongoDB instances, it falls back to conditional `findOneAndUpdate({ stock: { $gte: qty } })` with compensating rollbacks on failure.
3. **Honest Demo Payment Flow:** Until `STRIPE_SECRET_KEY` is configured, prepaid demo choices are explicitly recorded as `DEMO_PAID` with a clear disclosure note, and COD is stored as `PENDING`. Real revenue analytics distinguish `PAID` from gross order volume.
4. **Resilient Frontend State:** `AuthContext`, `CartContext`, and `ToastContext` decouple session, cart/wishlist/coupon, and notification concerns from page components. Protected routes enforce auth and admin gates client-side while the API enforces them authoritatively server-side.
