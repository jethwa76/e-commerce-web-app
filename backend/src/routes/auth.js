const router = require('express').Router();
const User = require('../models/User');
const Product = require('../models/Product');
const { protect, requireDatabase, asyncHandler } = require('../middleware/auth');
const { ApiError } = require('../utils/apiError');
const { isValidObjectId } = require('../utils/sanitize');
const { signToken, setAuthCookie, clearAuthCookie } = require('../services/authCookie');
const {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  changePasswordSchema,
  addressSchema,
} = require('../validators/schemas');

router.post(
  '/register',
  requireDatabase,
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const existing = await User.exists({ email: data.email });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const user = await User.create({
      name: data.name,
      email: data.email,
      password: data.password,
      role: 'USER',
      lastLoginAt: new Date(),
    });

    const token = signToken(user);
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Welcome to ShopSphere!',
      data: { user: user.toSafeObject(), token },
    });
  })
);

router.post(
  '/login',
  requireDatabase,
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email }).select('+password');
    if (!user || !(await user.matchesPassword(data.password))) {
      throw new ApiError(401, 'Email or password is incorrect.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'This account has been deactivated. Please contact support.');
    }

    user.lastLoginAt = new Date();
    await user.save({ validateModifiedOnly: true });

    const token = signToken(user);
    setAuthCookie(res, token);

    res.json({
      success: true,
      message: 'Welcome back!',
      data: { user: user.toSafeObject(), token },
    });
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
});

router.get('/me', protect, (req, res) => {
  res.json({ success: true, data: { user: req.user.toSafeObject() } });
});

router.patch(
  '/profile',
  protect,
  asyncHandler(async (req, res) => {
    const data = profileUpdateSchema.parse(req.body);
    if (data.name !== undefined) req.user.name = data.name;
    if (data.phone !== undefined) req.user.phone = data.phone;
    await req.user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: req.user.toSafeObject() },
    });
  })
);

router.patch(
  '/password',
  protect,
  asyncHandler(async (req, res) => {
    const data = changePasswordSchema.parse(req.body);
    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.matchesPassword(data.currentPassword))) {
      throw new ApiError(400, 'Current password is incorrect.');
    }
    if (data.currentPassword === data.newPassword) {
      throw new ApiError(400, 'New password must be different from your current password.');
    }

    user.password = data.newPassword;
    await user.save();

    const token = signToken(user);
    setAuthCookie(res, token);

    res.json({
      success: true,
      message: 'Password updated successfully.',
      data: { token },
    });
  })
);

// Addresses CRUD
router.get('/addresses', protect, (req, res) => {
  res.json({ success: true, data: { addresses: req.user.addresses || [] } });
});

router.post(
  '/addresses',
  protect,
  asyncHandler(async (req, res) => {
    const data = addressSchema.parse(req.body);
    if (data.isDefault || req.user.addresses.length === 0) {
      req.user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
      data.isDefault = true;
    }
    req.user.addresses.push(data);
    await req.user.save();

    res.status(201).json({
      success: true,
      message: 'Address saved.',
      data: { addresses: req.user.addresses, user: req.user.toSafeObject() },
    });
  })
);

router.patch(
  '/addresses/:addressId',
  protect,
  asyncHandler(async (req, res) => {
    const address = req.user.addresses.id(req.params.addressId);
    if (!address) throw new ApiError(404, 'Address not found.');

    const data = addressSchema.partial().parse(req.body);
    if (data.isDefault) {
      req.user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }
    Object.assign(address, data);
    await req.user.save();

    res.json({
      success: true,
      message: 'Address updated.',
      data: { addresses: req.user.addresses, user: req.user.toSafeObject() },
    });
  })
);

router.delete(
  '/addresses/:addressId',
  protect,
  asyncHandler(async (req, res) => {
    const address = req.user.addresses.id(req.params.addressId);
    if (!address) throw new ApiError(404, 'Address not found.');

    const wasDefault = address.isDefault;
    address.deleteOne();
    if (wasDefault && req.user.addresses.length > 0) {
      req.user.addresses[0].isDefault = true;
    }
    await req.user.save();

    res.json({
      success: true,
      message: 'Address removed.',
      data: { addresses: req.user.addresses, user: req.user.toSafeObject() },
    });
  })
);

// Wishlist sync
router.get(
  '/wishlist',
  protect,
  asyncHandler(async (req, res) => {
    await req.user.populate('wishlist');
    res.json({ success: true, data: { wishlist: req.user.wishlist || [] } });
  })
);

router.post(
  '/wishlist/:productId',
  protect,
  asyncHandler(async (req, res) => {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      throw new ApiError(400, 'Invalid product identifier.');
    }
    const exists = await Product.exists({ _id: productId });
    if (!exists) throw new ApiError(404, 'Product not found.');

    const index = req.user.wishlist.findIndex((id) => String(id) === String(productId));
    let added = false;
    if (index === -1) {
      req.user.wishlist.push(productId);
      added = true;
    } else {
      req.user.wishlist.splice(index, 1);
    }
    await req.user.save();
    await req.user.populate('wishlist');

    res.json({
      success: true,
      message: added ? 'Added to wishlist.' : 'Removed from wishlist.',
      data: { added, wishlist: req.user.wishlist },
    });
  })
);

module.exports = router;
