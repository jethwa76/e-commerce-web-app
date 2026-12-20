const router = require('express').Router();
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Review = require('../models/Review');
const Coupon = require('../models/Coupon');
const Category = require('../models/Category');
const ContactMessage = require('../models/ContactMessage');
const { protect, allow, requireDatabase, asyncHandler } = require('../middleware/auth');
const { isValidObjectId } = require('../utils/sanitize');
const { ApiError } = require('../utils/apiError');
const { recalculateProductRating } = require('./products');

router.use(requireDatabase, protect, allow('ADMIN'));

router.get(
  '/metrics',
  asyncHandler(async (_req, res) => {
    const [
      revenueAgg,
      grossAgg,
      orders,
      users,
      products,
      lowStock,
      categories,
      activeCoupons,
      pendingOrders,
      unreadMessages,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $nin: ['CANCELLED', 'REFUNDED'] }, paymentStatus: 'PAID' } },
        { $group: { _id: null, total: { $sum: '$totals.total' } } },
      ]),
      Order.aggregate([
        { $match: { status: { $nin: ['CANCELLED', 'REFUNDED'] } } },
        { $group: { _id: null, total: { $sum: '$totals.total' }, count: { $sum: 1 } } },
      ]),
      Order.countDocuments(),
      User.countDocuments({ role: 'USER' }),
      Product.countDocuments(),
      Product.countDocuments({ stock: { $lt: 10 }, isActive: true }),
      Category.countDocuments(),
      Coupon.countDocuments({ isActive: true }),
      Order.countDocuments({ status: { $in: ['PENDING', 'CONFIRMED', 'PROCESSING'] } }),
      ContactMessage.countDocuments({ status: 'NEW' }),
    ]);

    const verifiedRevenue = revenueAgg[0]?.total || 0;
    const orderVolume = grossAgg[0]?.total || 0;
    const activeOrdersCount = grossAgg[0]?.count || 0;

    res.json({
      success: true,
      data: {
        // Distinguish verified paid revenue from gross demo/COD order volume honestly.
        revenue: verifiedRevenue,
        orderVolume,
        orders,
        pendingOrders,
        users,
        products,
        lowStock,
        categories,
        activeCoupons,
        unreadMessages,
        averageOrderValue: activeOrdersCount ? Math.round(orderVolume / activeOrdersCount) : 0,
      },
    });
  })
);

router.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const [dailySales, ordersByStatus, categoryBreakdown, lowStockProducts, topProducts] =
      await Promise.all([
        Order.aggregate([
          {
            $match: {
              createdAt: { $gte: thirtyDaysAgo },
              status: { $nin: ['CANCELLED', 'REFUNDED'] },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              revenue: { $sum: '$totals.total' },
              orders: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Product.aggregate([
          { $match: { isActive: true } },
          {
            $group: {
              _id: '$category',
              products: { $sum: 1 },
              totalStock: { $sum: '$stock' },
            },
          },
          { $sort: { products: -1 } },
        ]),
        Product.find({ stock: { $lt: 10 }, isActive: true })
          .select('name sku category stock price image')
          .sort({ stock: 1 })
          .limit(12)
          .lean(),
        Order.aggregate([
          { $match: { status: { $nin: ['CANCELLED', 'REFUNDED'] } } },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.product',
              name: { $first: '$items.name' },
              unitsSold: { $sum: '$items.quantity' },
              revenue: { $sum: '$items.finalPrice' },
            },
          },
          { $sort: { revenue: -1 } },
          { $limit: 5 },
        ]),
      ]);

    res.json({
      success: true,
      data: {
        dailySales,
        ordersByStatus,
        categoryBreakdown,
        lowStockProducts,
        topProducts,
      },
    });
  })
);

router.get(
  '/customers',
  asyncHandler(async (_req, res) => {
    const [customers, orderStats] = await Promise.all([
      User.find()
        .select('name email role phone isActive addresses createdAt lastLoginAt')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
      Order.aggregate([
        { $match: { status: { $nin: ['CANCELLED'] } } },
        {
          $group: {
            _id: '$user',
            orderCount: { $sum: 1 },
            totalSpent: { $sum: '$totals.total' },
          },
        },
      ]),
    ]);

    const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));
    const enriched = customers.map((c) => ({
      ...c,
      id: String(c._id),
      orderCount: statsMap.get(String(c._id))?.orderCount || 0,
      totalSpent: statsMap.get(String(c._id))?.totalSpent || 0,
    }));

    res.json({ success: true, data: { customers: enriched } });
  })
);

router.get(
  '/reviews',
  asyncHandler(async (_req, res) => {
    const reviews = await Review.find()
      .populate('product', 'name slug image')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: { reviews } });
  })
);

router.delete(
  '/reviews/:id',
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid review ID.');
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) throw new ApiError(404, 'Review not found.');
    await recalculateProductRating(review.product);
    res.json({ success: true, message: 'Review deleted.' });
  })
);

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const status = String(req.query.status || '').trim();
    const filter = status ? { status } : {};
    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, data: { orders } });
  })
);

module.exports = router;
