# ShopSphere

ShopSphere is a production-ready full-stack e-commerce platform for curated lifestyle goods. It pairs a **React + Vite + Tailwind CSS v4** storefront and admin dashboard with a **Node.js + Express + MongoDB (Mongoose)** REST API.

> **Demo payment notice:** When `STRIPE_SECRET_KEY` is not configured, checkout supports Cash on Delivery (`PENDING`) and clearly labelled simulated Card/UPI payments (`DEMO_PAID`). No real charges ever occur.

## Features

### Storefront (17 Complete Pages)
- **Home** — Editorial hero, department categories, featured product edit, benefits strip, promo banner
- **Shop / Products** — Debounced search, category filters, max-price filter, in-stock toggle, sorting, URL-synced filters, server pagination
- **Product Details** — Multi-image gallery, specifications, stock alerts, wishlist toggle, verified customer reviews & rating form, related products
- **Cart & Wishlist** — Persistent `localStorage` state, stock-capped quantity controls, coupon code validation, free-shipping progress bar, tax/shipping estimate
- **Authentication & Account** — Register, Login, Logout (HTTP-only cookie + Bearer JWT), Profile editing, Password change, Saved Addresses CRUD
- **Checkout & Orders** — Saved/new address selection, coupon application, clearly labelled demo/COD payments, Order Success page, Order History, Order Detail with visual status stepper & timeline, customer self-cancellation (restores stock)
- **Info Pages** — About Us, Contact Us (persisted to MongoDB), searchable FAQ accordion, 404 Not Found

### Full Admin Dashboard (`/admin`)
- **Analytics Overview** — Verified paid revenue vs. gross order volume, order count, customers, AOV, low-stock alerts, 30-day SVG sales chart, top products, orders by status
- **Products & Inventory** — Create, edit, delete products with modal validation and inline quick-stock adjusters
- **Orders Management** — View all customer orders and transition order statuses with finalized-order protection
- **Customers** — Customer list with order counts and lifetime spend
- **Categories, Coupons, Reviews & Inbox** — Full CRUD for categories & coupons, review moderation (recalculates product rating), and contact message triage

### Security & Backend Reliability
- Strict **Zod** validation for all request bodies
- **JWT** authentication supporting both HTTP-only cookies and `Authorization: Bearer` tokens
- `bcryptjs` password hashing (cost 12) and server-side RBAC (`USER` / `ADMIN`)
- **Server-side pricing** — ignores any client-supplied prices, discounts, tax, or totals
- **Transactions + safe fallback** — uses MongoDB multi-document transactions on replica sets / Atlas, and atomic conditional `findOneAndUpdate` with compensating rollback on standalone MongoDB
- Helmet, strict CORS with credentials, JSON body limits, rate limiting, NoSQL operator sanitization, and centralized error handling

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router 7, Axios, Lucide Icons
- **Backend:** Node.js 20+, Express 4, MongoDB 7, Mongoose 8, Zod, JWT, bcryptjs, Helmet, Morgan
- **Testing:** Jest + Supertest + `mongodb-memory-server` (backend), Vitest + React Testing Library (frontend)
- **DevOps:** Docker, Docker Compose, Nginx SPA fallback, Vercel config, Render Blueprint, GitHub Actions CI

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md), and [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md).

## Screenshots

Add captured screenshots of your deployed instance here before sharing publicly:
- `docs/screenshots/home.png` — Storefront Home & Featured Edit
- `docs/screenshots/shop.png` — Catalog with Filters & Search
- `docs/screenshots/product-detail.png` — Gallery, Specs & Reviews
- `docs/screenshots/admin.png` — Admin Dashboard & Sales Analytics

## Run Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and a strong `JWT_SECRET`.
3. **Seed sample data (requires MongoDB):**
   ```bash
   npm run seed
   ```
4. **Start both frontend and backend:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
   - Health check: `http://localhost:5000/api/health`

### Seeded Development Accounts
- **Admin:** `admin@shopsphere.dev` / `Admin@12345`
- **Shopper:** `user@shopsphere.dev` / `User@12345`

*(Change or remove seeded passwords before deploying to any public environment.)*

### Sample Coupon Codes (after seeding)
- `WELCOME10` — 10% off orders ₹999+ (max ₹500)
- `SAVE300` — ₹300 off orders ₹2,500+
- `STUDIO15` — 15% off orders ₹3,000+ (max ₹750)

## Testing & Build

```bash
# Run syntax checks / lint
npm run lint

# Run backend Jest + Supertest integration tests
npm run test:backend

# Run frontend Vitest + React Testing Library tests
npm run test:frontend

# Run all tests
npm test

# Production frontend build
npm run build
```

## Deployment

- **Full-stack Docker Compose:** Run `docker compose up --build` (starts MongoDB 7 with healthcheck, Express API on `:5000`, and Nginx-served React frontend on `:8080` with `/api` proxy and SPA fallback).
- **Recommended Cloud Stack:**
  1. **Database:** MongoDB Atlas (supports full multi-document transactions).
  2. **Backend API:** Deploy `backend/` to Render (via [render.yaml](render.yaml)) or Railway. Set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`.
  3. **Frontend:** Deploy `frontend/` to Vercel (uses [frontend/vercel.json](frontend/vercel.json)) or Netlify with `VITE_API_URL` pointing to the deployed API URL.
  4. *Note:* GitHub Pages is static-only and cannot host the required backend API. The GitHub Actions workflow `.github/workflows/ci.yml` runs lint, backend/frontend tests, and production build checks on every push.

## API Overview

| Group | Key Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth & Account | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/profile`, `PATCH /api/auth/password`, `GET/POST/PATCH/DELETE /api/auth/addresses`, `GET/POST /api/auth/wishlist/:productId` |
| Catalog | `GET /api/products`, `GET /api/products/:idOrSlug`, `GET/POST /api/products/:id/reviews`, `GET /api/categories` |
| Coupons | `POST /api/coupons/validate`, `GET /api/coupons/active` |
| Orders | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel` |
| Contact | `POST /api/contact` |
| Admin (RBAC) | `GET /api/admin/metrics`, `GET /api/admin/analytics`, `GET /api/admin/customers`, `GET /api/admin/orders`, `PATCH /api/orders/:id/status`, `POST/PATCH/DELETE /api/products`, `POST/PATCH/DELETE /api/categories`, `GET/POST/PATCH/DELETE /api/coupons`, `GET/DELETE /api/admin/reviews`, `GET/PATCH /api/contact` |
