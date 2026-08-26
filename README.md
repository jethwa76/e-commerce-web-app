# ShopSphere

ShopSphere is a polished full-stack commerce portfolio application for curated lifestyle goods. It combines a Vite/React storefront with an Express and MongoDB REST API.

## Features

- Responsive storefront, searchable catalog, filtering, sorting, product details, related products, cart, wishlist and checkout
- JWT authentication with hashed passwords, role-based server authorization and profile support
- MongoDB models for users, products and orders; transactional inventory reduction during checkout
- Admin API for products, order-status updates and business metrics
- Secure defaults: Helmet, CORS, JSON body limits, rate limiting, Zod validation and centralized error responses

## Run locally

1. Copy `.env.example` to `backend/.env` and set `MONGODB_URI` and a strong `JWT_SECRET`.
2. Run `npm install` from the project root.
3. Run `npm run seed --workspace backend` to add sample products and development accounts.
4. Run `npm run dev`, then open `http://localhost:5173`.

The product browsing experience has a built-in read-only catalog fallback when `MONGODB_URI` is not present. Authentication, checkout, inventory and admin metrics require MongoDB.

Development credentials after seeding: `admin@shopsphere.dev` / `Admin@12345` and `user@shopsphere.dev` / `User@12345`. Change these in every non-development environment.

## Deployment

Deploy `frontend` to Vercel or Netlify with `VITE_API_URL` set to the deployed API URL. Deploy `backend` to Render/Railway with `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CLIENT_URL` configured. A MongoDB Atlas connection string is recommended. The included Docker Compose configuration starts MongoDB plus the API locally.

## API overview

`GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/profile`, `GET /api/products`, `GET /api/products/:id`, `POST /api/orders`, `GET /api/orders`, `PATCH /api/orders/:id/status`, and `GET /api/admin/metrics`.

See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) for request details.
