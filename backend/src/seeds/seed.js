require('dotenv').config();
const { connectDatabase, disconnectDatabase } = require('../config/db');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const Order = require('../models/Order');
const Review = require('../models/Review');
const { products, categories, coupons } = require('../data/catalog');

async function seed() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('Cannot seed: MONGODB_URI is not configured or MongoDB is unreachable.');
    process.exit(1);
  }

  console.info('Clearing existing collections...');
  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
    User.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
  ]);

  await Category.insertMany(categories);
  const createdProducts = await Product.insertMany(
    products.map(({ id: _idStr, _id: _mongoStr, ...rest }) => rest)
  );
  await Coupon.insertMany(coupons);

  const [adminUser, demoUser] = await User.create([
    {
      name: 'ShopSphere Admin',
      email: 'admin@shopsphere.dev',
      password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
      role: 'ADMIN',
      phone: '+91 98765 00001',
    },
    {
      name: 'Aarav Mehta',
      email: 'user@shopsphere.dev',
      password: process.env.SEED_USER_PASSWORD || 'User@12345',
      role: 'USER',
      phone: '+91 98765 11223',
      addresses: [
        {
          label: 'Home',
          name: 'Aarav Mehta',
          phone: '+91 98765 11223',
          line1: '42 Indiranagar 100 Feet Road',
          line2: 'Near CMH Metro Station',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
          isDefault: true,
        },
      ],
    },
  ]);

  // Seed realistic sample reviews and a historic order so analytics & product details look authentic immediately.
  const firstTwo = createdProducts.slice(0, 2);
  await Review.create([
    {
      product: firstTwo[0]._id,
      user: demoUser._id,
      userName: demoUser.name,
      rating: 5,
      title: 'Calm sound and super comfortable',
      comment: 'Wore these across a 4-hour flight and barely noticed them on. Noise cancellation handles cabin hum cleanly.',
      verifiedPurchase: true,
    },
    {
      product: firstTwo[1]._id,
      user: demoUser._id,
      userName: demoUser.name,
      rating: 5,
      title: 'Solid build and crisp typing feel',
      comment: 'The aluminum frame has reassuring heft and switching between my laptop and tablet is instant.',
      verifiedPurchase: true,
    },
  ]);

  const sampleSubtotal = firstTwo[0].price + firstTwo[1].price;
  const sampleTax = Math.round(sampleSubtotal * 0.05);
  await Order.create({
    orderNumber: 'SS-SEED-1001',
    user: demoUser._id,
    items: firstTwo.map((p) => ({
      product: p._id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      image: p.image,
      quantity: 1,
      unitPrice: p.price,
      finalPrice: p.price,
    })),
    shippingAddress: {
      name: demoUser.name,
      phone: demoUser.phone,
      line1: '42 Indiranagar 100 Feet Road',
      line2: 'Near CMH Metro Station',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
    },
    totals: {
      subtotal: sampleSubtotal,
      shipping: 0,
      tax: sampleTax,
      discount: 0,
      total: sampleSubtotal + sampleTax,
    },
    paymentMethod: 'DEMO_CARD',
    paymentStatus: 'DEMO_PAID',
    paymentNote: 'Seeded demo order — no real transaction occurred.',
    status: 'DELIVERED',
    timeline: [
      { status: 'PENDING', note: 'Order placed.' },
      { status: 'CONFIRMED', note: 'Demo payment confirmed.' },
      { status: 'SHIPPED', note: 'Dispatched from Bengaluru hub.' },
      { status: 'DELIVERED', note: 'Delivered to recipient.' },
    ],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
  });

  console.info('Seed completed successfully:', {
    categories: categories.length,
    products: createdProducts.length,
    coupons: coupons.length,
    admin: adminUser.email,
    user: demoUser.email,
  });

  await disconnectDatabase();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
