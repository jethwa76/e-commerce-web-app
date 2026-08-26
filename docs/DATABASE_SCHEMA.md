# Database schema

- **User**: unique email, bcrypt password hash, role, profile, addresses and wishlist references.
- **Product**: unique slug and SKU, searchable name/brand/description, category, pricing, stock, images and specifications.
- **Order**: owner reference, immutable line-item snapshots, shipping address snapshot, totals, payment state, lifecycle status and dated timeline.

Indexes cover email, product slug/SKU/category/price and order owner/status. Reviews, payments, coupons and audit logs are intentionally separate extension points; no secret payment card data is stored.
