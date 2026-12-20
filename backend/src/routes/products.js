const router = require('express').Router();
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');
const { isDbConnected } = require('../config/db');
const { products: demoProducts } = require('../data/catalog');
const { protect, allow, requireDatabase, asyncHandler } = require('../middleware/auth');
const { ApiError } = require('../utils/apiError');
const { escapeRegex, isValidObjectId, slugify } = require('../utils/sanitize');
const { productCreateSchema, productUpdateSchema, reviewSchema } = require('../validators/schemas');

async function recalculateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: productId } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      rating: Math.round(stats[0].avgRating * 10) / 10,
      reviewCount: stats[0].count,
    });
  } else {
    await Product.findByIdAndUpdate(productId, { rating: 0, reviewCount: 0 });
  }
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const sort = String(req.query.sort || 'newest');
    const featured = req.query.featured === 'true';
    const inStock = req.query.inStock === 'true';
    const includeInactive = req.query.includeInactive === 'true';
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : 0;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : Infinity;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));

    if (!isDbConnected()) {
      const needle = search.toLowerCase();
      let items = demoProducts.filter(
        (p) =>
          (!category || p.category.toLowerCase() === category.toLowerCase()) &&
          (!featured || p.featured) &&
          (!inStock || p.stock > 0) &&
          (!needle ||
            `${p.name} ${p.brand} ${p.description} ${p.category}`.toLowerCase().includes(needle)) &&
          p.price >= (Number.isFinite(minPrice) ? minPrice : 0) &&
          p.price <= (Number.isFinite(maxPrice) ? maxPrice : Infinity)
      );

      if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
      else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
      else if (sort === 'rating') items.sort((a, b) => b.rating - a.rating);
      else if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));

      const total = items.length;
      const start = (page - 1) * limit;
      return res.json({
        success: true,
        demo: true,
        data: {
          products: items.slice(start, start + limit),
          pagination: {
            page,
            limit,
            pages: Math.max(1, Math.ceil(total / limit)),
            total,
          },
          categories: [...new Set(demoProducts.map((p) => p.category))].sort(),
        },
      });
    }

    const filter = {};
    if (!includeInactive) filter.isActive = true;
    if (category) filter.category = { $regex: new RegExp(`^${escapeRegex(category)}$`, 'i') };
    if (featured) filter.featured = true;
    if (inStock) filter.stock = { $gt: 0 };

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { brand: rx }, { description: rx }, { category: rx }, { sku: rx }];
    }

    if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
      filter.price = {};
      if (Number.isFinite(minPrice) && minPrice > 0) filter.price.$gte = minPrice;
      if (Number.isFinite(maxPrice) && maxPrice !== Infinity) filter.price.$lte = maxPrice;
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    const sortMap = {
      newest: { createdAt: -1 },
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      rating: { rating: -1, reviewCount: -1 },
      name: { name: 1 },
      'stock-asc': { stock: 1 },
    };
    const sortQuery = sortMap[sort] || sortMap.newest;

    const [items, total, categories] = await Promise.all([
      Product.find(filter)
        .sort(sortQuery)
        .skip((page - 1) * limit)
        .limit(limit),
      Product.countDocuments(filter),
      Product.distinct('category', { isActive: true }),
    ]);

    return res.json({
      success: true,
      data: {
        products: items.map((p) => p.toJSON()),
        pagination: {
          page,
          limit,
          pages: Math.max(1, Math.ceil(total / limit)),
          total,
        },
        categories: categories.sort(),
      },
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const param = req.params.id;

    if (!isDbConnected()) {
      const product = demoProducts.find((p) => p.id === param || p.slug === param);
      if (!product) throw new ApiError(404, 'Product not found.');
      const related = demoProducts
        .filter((p) => p.category === product.category && p.id !== product.id)
        .slice(0, 4);
      return res.json({
        success: true,
        demo: true,
        data: { product, related, reviews: [] },
      });
    }

    // Safely avoid CastError when looking up by slug instead of ObjectId.
    const lookup = isValidObjectId(param) ? { $or: [{ _id: param }, { slug: param }] } : { slug: param };
    const product = await Product.findOne(lookup);
    if (!product) throw new ApiError(404, 'Product not found.');

    const [related, reviews] = await Promise.all([
      Product.find({
        _id: { $ne: product._id },
        category: product.category,
        isActive: true,
      })
        .sort({ rating: -1 })
        .limit(4),
      Review.find({ product: product._id }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    return res.json({
      success: true,
      data: {
        product: product.toJSON(),
        related: related.map((p) => p.toJSON()),
        reviews,
      },
    });
  })
);

// Product Reviews
router.get(
  '/:id/reviews',
  requireDatabase,
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const lookup = isValidObjectId(param) ? { $or: [{ _id: param }, { slug: param }] } : { slug: param };
    const product = await Product.findOne(lookup).select('_id rating reviewCount');
    if (!product) throw new ApiError(404, 'Product not found.');

    const reviews = await Review.find({ product: product._id }).sort({ createdAt: -1 }).lean();
    res.json({
      success: true,
      data: { reviews, rating: product.rating, reviewCount: product.reviewCount },
    });
  })
);

router.post(
  '/:id/reviews',
  requireDatabase,
  protect,
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const lookup = isValidObjectId(param) ? { $or: [{ _id: param }, { slug: param }] } : { slug: param };
    const product = await Product.findOne(lookup).select('_id');
    if (!product) throw new ApiError(404, 'Product not found.');

    const data = reviewSchema.parse(req.body);
    const hasPurchased = await Order.exists({
      user: req.user._id,
      'items.product': product._id,
      status: { $nin: ['CANCELLED'] },
    });

    const review = await Review.findOneAndUpdate(
      { product: product._id, user: req.user._id },
      {
        product: product._id,
        user: req.user._id,
        userName: req.user.name,
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        verifiedPurchase: Boolean(hasPurchased),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );

    await recalculateProductRating(product._id);
    const updatedProduct = await Product.findById(product._id).select('rating reviewCount');

    res.status(201).json({
      success: true,
      message: 'Thank you for your review!',
      data: {
        review,
        rating: updatedProduct.rating,
        reviewCount: updatedProduct.reviewCount,
      },
    });
  })
);

// Admin Product CRUD
router.post(
  '/',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = productCreateSchema.parse(req.body);
    const slug = data.slug ? slugify(data.slug) : `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}`;
    const images = data.images && data.images.length > 0 ? data.images : [data.image];

    const product = await Product.create({
      ...data,
      slug,
      images,
      originalPrice: data.originalPrice ?? undefined,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: { product: product.toJSON() },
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
      throw new ApiError(400, 'Invalid product ID.');
    }
    const data = productUpdateSchema.parse(req.body);
    if (data.slug) data.slug = slugify(data.slug);
    if (data.originalPrice === null) data.originalPrice = undefined;

    const product = await Product.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!product) throw new ApiError(404, 'Product not found.');

    res.json({
      success: true,
      message: 'Product updated successfully.',
      data: { product: product.toJSON() },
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
      throw new ApiError(400, 'Invalid product ID.');
    }
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');
    await Review.deleteMany({ product: product._id });

    res.json({ success: true, message: 'Product deleted successfully.' });
  })
);

module.exports = router;
module.exports.recalculateProductRating = recalculateProductRating;
