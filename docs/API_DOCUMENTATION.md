# API documentation

All success responses use `{ "success": true, "data": {} }`; failures include a false `success`, a human-friendly `message`, and validation errors when relevant. Send JWTs as `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | no | service health |
| POST | `/api/auth/register` | no | `{name,email,password}` registration |
| POST | `/api/auth/login` | no | `{email,password}` login |
| GET/PATCH | `/api/auth/me`, `/api/auth/profile` | user | read/update account |
| GET | `/api/products?search=&category=&sort=&page=&limit=` | no | paginated catalog |
| GET | `/api/products/:id` | no | product by Mongo id or slug |
| POST/PATCH/DELETE | `/api/products` | admin | product management |
| POST | `/api/orders` | user | order body `{items:[{productId,quantity}],shippingAddress}` |
| GET | `/api/orders` | user/admin | own orders or all admin orders |
| PATCH | `/api/orders/:id/status` | admin | logical order status update |
| GET | `/api/admin/metrics` | admin | dashboard business metrics |

Order creation derives price, taxes, shipping and stock on the server. It ignores all client totals and uses a MongoDB transaction to keep inventory and the order consistent.
