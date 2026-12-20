const router = require('express').Router();
const { z } = require('zod');
const Coupon = require('../models/Coupon');
const { protect, allow, requireDatabase, asyncHandler } = require('../middleware/auth');
const { ApiError } = require('../utils/apiError');
const { isValidObjectId } = require('../utils/sanitize');
const { couponSchema } = require('../validators/schemas');

// Validate a coupon against a subtotal preview (final verification always happens inside POST /api/orders).
router.post(
  '/validate',
  requireDatabase,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        code: z.string().trim().min(1, 'Enter a coupon code.'),
        subtotal: z.coerce.number().min(0),
      })
      .parse(req.body);

    const coupon = await Coupon.findOne({ code: body.code.toUpperCase() });
    if (!coupon) {
      throw new ApiError(404, 'Coupon code not found.');
    }

    const result = coupon.calculateDiscount(body.subtotal);
    if (!result.valid) {
      throw new ApiError(400, result.reason);
    }

    res.json({
      success: true,
      message: `Coupon ${coupon.code} applied!`,
      data: {
        code: coupon.code,
        description: coupon.description,
        type: coupon.type,
        value: coupon.value,
        discount: result.discount,
      },
    });
  })
);

// Public list of active non-expired promotional codes (only non-sensitive info)
router.get(
  '/active',
  requireDatabase,
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .select('code description type value minOrderAmount maxDiscount expiresAt')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: { coupons } });
  })
);

// Admin Coupons CRUD
router.get(
  '/',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (_req, res) => {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: { coupons } });
  })
);

router.post(
  '/',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = couponSchema.parse(req.body);
    if (data.type === 'PERCENT' && data.value > 90) {
      throw new ApiError(422, 'Percentage discount cannot exceed 90%.');
    }
    const coupon = await Coupon.create({
      ...data,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
    });
    res.status(201).json({
      success: true,
      message: 'Coupon created.',
      data: { coupon },
    });
  })
);

router.patch(
  '/:id',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      throw new ApiError(400, 'Invalid coupon ID.');
    }
    const data = couponSchema.partial().parse(req.body);
    if (data.expiresAt !== undefined) {
      data.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
    }
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!coupon) throw new ApiError(404, 'Coupon not found.');
    res.json({
      success: true,
      message: 'Coupon updated.',
      data: { coupon },
    });
  })
);

router.delete(
  '/:id',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      throw new ApiError(400, 'Invalid coupon ID.');
    }
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) throw new ApiError(404, 'Coupon not found.');
    res.json({ success: true, message: 'Coupon deleted.' });
  })
);

module.exports = router;
