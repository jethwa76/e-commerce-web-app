const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Category = require('../src/models/Category');
const Coupon = require('../src/models/Coupon');
const { startTestDb, clearTestDb, stopTestDb } = require('./setup');

beforeAll(async () => {
  await startTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

async function registerUser(overrides = {}) {
  const payload = {
    name: 'Test Shopper',
    email: 'shopper@example.com',
    password: 'Password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, user: res.body.data?.user, token: res.body.data?.token };
}

async function createAdmin() {
  const { res, user } = await registerUser({
    name: 'Admin User',
    email: 'admin@shopsphere.dev',
    password: 'AdminPassword123',
  });
  await User.findByIdAndUpdate(user.id, { role: 'ADMIN' });
  const login = await request(app).post('/api/auth/login').send({
    email: 'admin@shopsphere.dev',
    password: 'AdminPassword123',
  });
  return {
    token: login.body.data.token,
    user: login.body.data.user,
    cookie: login.headers['set-cookie'],
    registerRes: res,
  };
}

async function seedSampleProduct(overrides = {}) {
  return Product.create({
    name: 'Aura Headphones',
    slug: 'aura-headphones',
    description: 'Studio wireless headphones with active noise cancellation.',
    category: 'Audio',
    brand: 'Aurora',
    price: 2500,
    originalPrice: 3200,
    stock: 10,
    sku: `SS-${Math.floor(1000 + Math.random() * 9000)}`,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'],
    featured: true,
    ...overrides,
  });
}

describe('Health & Error Handling', () => {
  it('returns healthy status when connected to MongoDB', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('healthy');
    expect(res.body.database.connected).toBe(true);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('Authentication & User Management', () => {
  it('registers a user, sets HTTP-only cookie, hides password, and prevents duplicates', async () => {
    const { res, user, token } = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(user.password).toBeUndefined();
    expect(token).toBeTruthy();
    expect(res.headers['set-cookie']?.join(';')).toMatch(/HttpOnly/i);

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'shopper@example.com',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);
  });

  it('rejects weak passwords with 422 validation errors', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'invalid-email',
      password: 'short',
    });
    expect(res.status).toBe(422);
    expect(res.body.errors).toBeDefined();
  });

  it('logs in, accesses /me with bearer or cookie, updates profile, changes password, and logs out', async () => {
    await registerUser();

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'shopper@example.com',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({
      email: 'shopper@example.com',
      password: 'Password123',
    });
    expect(login.status).toBe(200);

    const meCookie = await agent.get('/api/auth/me');
    expect(meCookie.status).toBe(200);
    expect(meCookie.body.data.user.email).toBe('shopper@example.com');

    const profile = await agent.patch('/api/auth/profile').send({ name: 'Updated Name', phone: '9876543210' });
    expect(profile.status).toBe(200);
    expect(profile.body.data.user.name).toBe('Updated Name');

    const pwChange = await agent.patch('/api/auth/password').send({
      currentPassword: 'Password123',
      newPassword: 'NewPassword456',
    });
    expect(pwChange.status).toBe(200);

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('supports address CRUD and wishlist toggling', async () => {
    const { token } = await registerUser();
    const product = await seedSampleProduct();

    const addAddr = await request(app)
      .post('/api/auth/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'Work',
        line1: '10 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
      });
    expect(addAddr.status).toBe(201);
    const addrId = addAddr.body.data.addresses[0]._id;
    expect(addAddr.body.data.addresses[0].isDefault).toBe(true);

    const delAddr = await request(app)
      .delete(`/api/auth/addresses/${addrId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delAddr.status).toBe(200);
    expect(delAddr.body.data.addresses).toHaveLength(0);

    const wishAdd = await request(app)
      .post(`/api/auth/wishlist/${product._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(wishAdd.status).toBe(200);
    expect(wishAdd.body.data.added).toBe(true);
    expect(wishAdd.body.data.wishlist).toHaveLength(1);

    const wishRemove = await request(app)
      .post(`/api/auth/wishlist/${product._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(wishRemove.body.data.added).toBe(false);
    expect(wishRemove.body.data.wishlist).toHaveLength(0);
  });
});

describe('Authorization & RBAC', () => {
  it('blocks unauthenticated and non-admin access to admin endpoints', async () => {
    const unauth = await request(app).get('/api/admin/metrics');
    expect(unauth.status).toBe(401);

    const { token } = await registerUser();
    const forbidden = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${token}`);
    expect(forbidden.status).toBe(403);

    const createProd = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Hack' });
    expect(createProd.status).toBe(403);
  });
});

describe('Products, Categories & Reviews', () => {
  it('lists, filters, sorts, paginates, and resolves products by slug without CastError', async () => {
    await seedSampleProduct({ name: 'Alpha Speaker', slug: 'alpha-speaker', sku: 'SS-2001', price: 1500, category: 'Audio' });
    await seedSampleProduct({ name: 'Beta Lamp', slug: 'beta-lamp', sku: 'SS-2002', price: 3000, category: 'Home' });
    await seedSampleProduct({ name: 'Gamma Earbuds', slug: 'gamma-earbuds', sku: 'SS-2003', price: 2200, category: 'Audio' });

    const list = await request(app).get('/api/products?category=Audio&sort=price-asc');
    expect(list.status).toBe(200);
    expect(list.body.data.products).toHaveLength(2);
    expect(list.body.data.products[0].price).toBe(1500);
    expect(list.body.data.categories).toEqual(['Audio', 'Home']);

    const bySlug = await request(app).get('/api/products/beta-lamp');
    expect(bySlug.status).toBe(200);
    expect(bySlug.body.data.product.name).toBe('Beta Lamp');

    const audioDetail = await request(app).get('/api/products/alpha-speaker');
    expect(audioDetail.body.data.related).toHaveLength(1);
    expect(audioDetail.body.data.related[0].slug).toBe('gamma-earbuds');

    const missing = await request(app).get('/api/products/non-existent-slug');
    expect(missing.status).toBe(404);
  });

  it('allows admin product CRUD with Zod validation', async () => {
    const { token } = await createAdmin();

    const invalid = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'X' });
    expect(invalid.status).toBe(422);

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Minimal Desk Tray',
        description: 'Solid walnut valet tray for everyday desk organization.',
        category: 'Workspace',
        brand: 'Form',
        price: 1200,
        stock: 15,
        sku: 'SS-9001',
        image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800',
      });
    expect(created.status).toBe(201);
    const id = created.body.data.product.id;

    const updated = await request(app)
      .patch(`/api/products/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ stock: 25, price: 1100 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.product.stock).toBe(25);

    const deleted = await request(app)
      .delete(`/api/products/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
  });

  it('creates reviews and recalculates average product rating', async () => {
    const { token } = await registerUser();
    const product = await seedSampleProduct({ rating: 0, reviewCount: 0 });

    const reviewRes = await request(app)
      .post(`/api/products/${product._id}/reviews`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        rating: 4,
        title: 'Clean sound profile',
        comment: 'Really impressed with the comfort and battery life over a full week.',
      });
    expect(reviewRes.status).toBe(201);
    expect(reviewRes.body.data.rating).toBe(4);
    expect(reviewRes.body.data.reviewCount).toBe(1);
  });
});

describe('Orders, Coupons, Stock & Admin Analytics', () => {
  it('calculates totals server-side, applies coupon, decrements stock, and prevents client price tampering', async () => {
    const { token } = await registerUser();
    const product = await seedSampleProduct({ price: 2000, stock: 5 });
    await Coupon.create({
      code: 'SAVE10',
      type: 'PERCENT',
      value: 10,
      minOrderAmount: 1000,
      isActive: true,
    });

    const couponCheck = await request(app)
      .post('/api/coupons/validate')
      .send({ code: 'save10', subtotal: 4000 });
    expect(couponCheck.status).toBe(200);
    expect(couponCheck.body.data.discount).toBe(400);

    // Malicious client sends fake unitPrice/total fields
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: String(product._id), quantity: 2 }],
        couponCode: 'SAVE10',
        paymentMethod: 'DEMO_CARD',
        totals: { subtotal: 1, total: 1 },
        shippingAddress: {
          name: 'Test Shopper',
          line1: '123 Main St',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400001',
        },
      });

    expect(orderRes.status).toBe(201);
    const order = orderRes.body.data.order;
    // Subtotal: 4000, Discount: 400, Discounted: 3600, Shipping: 0 (>= 2000), Tax: 180 (5%), Total: 3780
    expect(order.totals).toEqual({
      subtotal: 4000,
      discount: 400,
      shipping: 0,
      tax: 180,
      total: 3780,
    });
    expect(order.paymentStatus).toBe('DEMO_PAID');
    expect(order.status).toBe('CONFIRMED');

    const refreshed = await Product.findById(product._id);
    expect(refreshed.stock).toBe(3);

    // Insufficient stock rejected
    const tooMany = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: String(product._id), quantity: 10 }],
        shippingAddress: {
          name: 'Test Shopper',
          line1: '123 Main St',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400001',
        },
      });
    expect(tooMany.status).toBe(409);

    // Customer cancels order -> restores stock
    const cancelRes = await request(app)
      .post(`/api/orders/${order._id}/cancel`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Ordered wrong color' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.order.status).toBe('CANCELLED');

    const restored = await Product.findById(product._id);
    expect(restored.stock).toBe(5);
  });

  it('prevents users from viewing another user order and allows admin status updates and analytics', async () => {
    const userA = await registerUser({ email: 'a@example.com' });
    const userB = await registerUser({ email: 'b@example.com' });
    const admin = await createAdmin();
    const product = await seedSampleProduct({ stock: 4 });
    await Category.create({ name: 'Audio', slug: 'audio' });

    const created = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        items: [{ productId: String(product._id), quantity: 1 }],
        paymentMethod: 'COD',
        shippingAddress: {
          name: 'User A',
          line1: '1 Park Lane',
          city: 'Delhi',
          state: 'Delhi',
          postalCode: '110001',
        },
      });
    const orderId = created.body.data.order._id;

    const stolen = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(stolen.status).toBe(403);

    const deliver = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'DELIVERED', note: 'Left at reception' });
    expect(deliver.status).toBe(200);

    const mutateFinal = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'SHIPPED' });
    expect(mutateFinal.status).toBe(409);

    const metrics = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(metrics.status).toBe(200);
    expect(metrics.body.data.orders).toBe(1);
    expect(metrics.body.data.products).toBe(1);
    expect(metrics.body.data.lowStock).toBe(1);

    const analytics = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.topProducts).toHaveLength(1);
  });

  it('accepts contact form submissions and allows admin triage', async () => {
    const admin = await createAdmin();
    const submit = await request(app).post('/api/contact').send({
      name: 'Maya',
      email: 'maya@example.com',
      subject: 'Bulk order inquiry',
      message: 'We would love to order 20 lamps for our design studio.',
    });
    expect(submit.status).toBe(201);

    const list = await request(app)
      .get('/api/contact')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(list.status).toBe(200);
    expect(list.body.data.messages).toHaveLength(1);
  });
});
