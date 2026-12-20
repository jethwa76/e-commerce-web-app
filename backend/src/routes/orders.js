const router = require('express').Router();
const mongoose = require('mongoose');
const { z } = require('zod');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const { canUseTransactions } = require('../config/db');
const { protect, allow, requireDatabase, asyncHandler } = require('../middleware/auth');
const { ApiError } = require('../utils/apiError');
const { isValidObjectId } = require('../utils/sanitize');
const { calculateOrderTotals, generateOrderNumber } = require('../services/orderPricing');
const { orderCreateSchema, orderStatusSchema } = require('../validators/schemas');

const FINAL_STATUSES = ['DELIVERED', 'CANCELLED', 'REFUNDED'];
const CANCELLABLE_BY_USER = ['PENDING', 'CONFIRMED'];

async function executeAtomicOrderFallback(body, user) {
  const decremented = [];
  let appliedCoupon = null;

  try {
    const items = [];
    for (const line of body.items) {
      if (!isValidObjectId(line.productId)) {
        throw new ApiError(400, 'One or more product identifiers are invalid.');
      }
      const product = await Product.findOneAndUpdate(
        { _id: line.productId, isActive: true, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } },
        { new: true }
      );
      if (!product) {
        const exists = await Product.findById(line.productId).select('name stock isActive');
        if (!exists || !exists.isActive) {
          throw new ApiError(404, 'One or more products are no longer available.');
        }
        throw new ApiError(409, `Insufficient stock for ${exists.name}. Only ${exists.stock} left.`);
      }
      decremented.push({ productId: product._id, quantity: line.quantity });
      items.push({
        product: product._id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        image: product.image,
        quantity: line.quantity,
        unitPrice: product.price,
        finalPrice: product.price * line.quantity,
      });
    }

    const pricing = await calculateOrderTotals(items, body.couponCode);
    if (pricing.error) {
      throw new ApiError(400, pricing.error);
    }

    if (pricing.coupon) {
      const updatedCoupon = await Coupon.findOneAndUpdate(
        {
          _id: pricing.coupon._id,
          isActive: true,
          $or: [
            { usageLimit: null },
            { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
          ],
        },
        { $inc: { usedCount: 1 } },
        { new: true }
      );
      if (!updatedCoupon) {
        throw new ApiError(409, 'Coupon usage limit was reached. Please remove the coupon and retry.');
      }
      appliedCoupon = updatedCoupon;
    }

    const isDemoPrepaid = body.paymentMethod === 'DEMO_CARD' || body.paymentMethod === 'DEMO_UPI';
    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: user._id,
      items,
      shippingAddress: body.shippingAddress,
      couponCode: appliedCoupon ? appliedCoupon.code : null,
      totals: pricing.totals,
      paymentMethod: body.paymentMethod,
      paymentStatus: isDemoPrepaid ? 'DEMO_PAID' : 'PENDING',
      paymentNote: isDemoPrepaid
        ? 'Demo payment simulation only — no real transaction occurred.'
        : 'Cash on Delivery — payment due upon delivery.',
      status: isDemoPrepaid ? 'CONFIRMED' : 'PENDING',
      timeline: [
        {
          status: 'PENDING',
          note: 'Order placed.',
        },
        ...(isDemoPrepaid
          ? [
              {
                status: 'CONFIRMED',
                note: 'Marked confirmed via clearly labelled demo payment flow (no real charge).',
              },
            ]
          : []),
      ],
    });

    return order;
  } catch (err) {
    // Compensating rollback for standalone MongoDB without transactions.
    for (const dec of decremented) {
      await Product.findByIdAndUpdate(dec.productId, { $inc: { stock: dec.quantity } }).catch(() => {});
    }
    if (appliedCoupon) {
      await Coupon.findByIdAndUpdate(appliedCoupon._id, { $inc: { usedCount: -1 } }).catch(() => {});
    }
    throw err;
  }
}

router.get(
  '/',
  requireDatabase,
  protect,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const status = String(req.query.status || '').trim();

    const filter = req.user.role === 'ADMIN' && req.query.scope === 'all' ? {} : { user: req.user._id };
    if (status) filter.status = status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          pages: Math.max(1, Math.ceil(total / limit)),
          total,
        },
      },
    });
  })
);

router.get(
  '/:id',
  requireDatabase,
  protect,
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const lookup = isValidObjectId(param)
      ? { $or: [{ _id: param }, { orderNumber: param }] }
      : { orderNumber: param };

    const order = await Order.findOne(lookup).populate('user', 'name email phone').lean();
    if (!order) throw new ApiError(404, 'Order not found.');

    const ownerId = order.user?._id ? String(order.user._id) : String(order.user);
    if (req.user.role !== 'ADMIN' && ownerId !== String(req.user._id)) {
      throw new ApiError(403, 'You do not have permission to view this order.');
    }

    res.json({ success: true, data: { order } });
  })
);

router.post(
  '/',
  requireDatabase,
  protect,
  asyncHandler(async (req, res) => {
    const body = orderCreateSchema.parse(req.body);

    // Collapse duplicate product IDs in cart payload to prevent bypassing stock checks.
    const mergedMap = new Map();
    for (const line of body.items) {
      mergedMap.set(line.productId, (mergedMap.get(line.productId) || 0) + line.quantity);
    }
    body.items = [...mergedMap.entries()].map(([productId, quantity]) => ({ productId, quantity }));

    let createdOrder;

    if (canUseTransactions()) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const items = [];
          for (const line of body.items) {
            if (!isValidObjectId(line.productId)) {
              throw new ApiError(400, 'Invalid product identifier in cart.');
            }
            const product = await Product.findOne({ _id: line.productId, isActive: true }).session(session);
            if (!product) {
              throw new ApiError(404, 'One or more products are no longer available.');
            }
            if (product.stock < line.quantity) {
              throw new ApiError(409, `Insufficient stock for ${product.name}. Only ${product.stock} left.`);
            }
            product.stock -= line.quantity;
            await product.save({ session });

            items.push({
              product: product._id,
              name: product.name,
              slug: product.slug,
              sku: product.sku,
              image: product.image,
              quantity: line.quantity,
              unitPrice: product.price,
              finalPrice: product.price * line.quantity,
            });
          }

          const pricing = await calculateOrderTotals(items, body.couponCode, session);
          if (pricing.error) {
            throw new ApiError(400, pricing.error);
          }

          if (pricing.coupon) {
            pricing.coupon.usedCount += 1;
            await pricing.coupon.save({ session });
          }

          const isDemoPrepaid = body.paymentMethod === 'DEMO_CARD' || body.paymentMethod === 'DEMO_UPI';
          const [order] = await Order.create(
            [
              {
                orderNumber: generateOrderNumber(),
                user: req.user._id,
                items,
                shippingAddress: body.shippingAddress,
                couponCode: pricing.coupon ? pricing.coupon.code : null,
                totals: pricing.totals,
                paymentMethod: body.paymentMethod,
                paymentStatus: isDemoPrepaid ? 'DEMO_PAID' : 'PENDING',
                paymentNote: isDemoPrepaid
                  ? 'Demo payment simulation only — no real transaction occurred.'
                  : 'Cash on Delivery — payment due upon delivery.',
                status: isDemoPrepaid ? 'CONFIRMED' : 'PENDING',
                timeline: [
                  { status: 'PENDING', note: 'Order placed.' },
                  ...(isDemoPrepaid
                    ? [
                        {
                          status: 'CONFIRMED',
                          note: 'Confirmed via demo payment simulation (no real charge).',
                        },
                      ]
                    : []),
                ],
              },
            ],
            { session }
          );
          createdOrder = order;
        });
      } finally {
        session.endSession();
      }
    } else {
      createdOrder = await executeAtomicOrderFallback(body, req.user);
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: { order: createdOrder },
    });
  })
);

router.post(
  '/:id/cancel',
  requireDatabase,
  protect,
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      throw new ApiError(400, 'Invalid order ID.');
    }
    const { reason = 'Cancelled by customer' } = z
      .object({ reason: z.string().trim().max(240).optional() })
      .parse(req.body || {});

    const order = await Order.findById(req.params.id);
    if (!order) throw new ApiError(404, 'Order not found.');

    const isAdmin = req.user.role === 'ADMIN';
    if (!isAdmin && String(order.user) !== String(req.user._id)) {
      throw new ApiError(403, 'You do not have permission to cancel this order.');
    }
    if (FINAL_STATUSES.includes(order.status)) {
      throw new ApiError(409, `Order cannot be cancelled because it is already ${order.status}.`);
    }
    if (!isAdmin && !CANCELLABLE_BY_USER.includes(order.status)) {
      throw new ApiError(409, 'This order is already being processed or shipped and cannot be self-cancelled.');
    }

    // Restore inventory
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }

    order.status = 'CANCELLED';
    order.cancelReason = reason;
    if (order.paymentStatus === 'DEMO_PAID' || order.paymentStatus === 'PAID') {
      order.paymentStatus = 'REFUNDED';
    }
    order.timeline.push({ status: 'CANCELLED', note: reason });
    await order.save();

    res.json({
      success: true,
      message: 'Order cancelled and inventory restored.',
      data: { order },
    });
  })
);

router.patch(
  '/:id/status',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      throw new ApiError(400, 'Invalid order ID.');
    }
    const { status, note } = orderStatusSchema.parse(req.body);
    const order = await Order.findById(req.params.id);
    if (!order) throw new ApiError(404, 'Order not found.');

    if (FINAL_STATUSES.includes(order.status)) {
      throw new ApiError(409, `Finalized orders (${order.status}) cannot be updated.`);
    }

    if (status === 'CANCELLED') {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
      if (order.paymentStatus === 'DEMO_PAID' || order.paymentStatus === 'PAID') {
        order.paymentStatus = 'REFUNDED';
      }
    }
    if (status === 'REFUNDED') {
      order.paymentStatus = 'REFUNDED';
    }

    order.status = status;
    order.timeline.push({ status, note: note || `Status updated to ${status}.` });
    await order.save();

    res.json({
      success: true,
      message: `Order status updated to ${status}.`,
      data: { order },
    });
  })
);

module.exports = router;
