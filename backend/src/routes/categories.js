const router = require('express').Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const { isDbConnected } = require('../config/db');
const { products: demoProducts, categories: demoCategories } = require('../data/catalog');
const { protect, allow, requireDatabase, asyncHandler } = require('../middleware/auth');
const { ApiError } = require('../utils/apiError');
const { isValidObjectId, slugify } = require('../utils/sanitize');
const { categorySchema } = require('../validators/schemas');

router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (!isDbConnected()) {
      return res.json({
        success: true,
        demo: true,
        data: { categories: demoCategories },
      });
    }

    const includeInactive = req.query.all === 'true';
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean();

    const counts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      id: String(cat._id),
      productCount: countMap.get(cat.name) || 0,
    }));

    // Fallback to distinct product categories if categories collection hasn't been seeded yet
    if (enriched.length === 0 && demoProducts.length >= 0) {
      const distinct = await Product.distinct('category', { isActive: true });
      return res.json({
        success: true,
        data: {
          categories: distinct.sort().map((name) => ({
            id: slugify(name),
            name,
            slug: slugify(name),
            isActive: true,
            productCount: countMap.get(name) || 0,
          })),
        },
      });
    }

    return res.json({ success: true, data: { categories: enriched } });
  })
);

router.post(
  '/',
  requireDatabase,
  protect,
  allow('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = categorySchema.parse(req.body);
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    const category = await Category.create({ ...data, slug });
    res.status(201).json({
      success: true,
      message: 'Category created.',
      data: { category },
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
      throw new ApiError(400, 'Invalid category ID.');
    }
    const data = categorySchema.partial().parse(req.body);
    if (data.name && !data.slug) {
      data.slug = slugify(data.name);
    } else if (data.slug) {
      data.slug = slugify(data.slug);
    }
    const category = await Category.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!category) throw new ApiError(404, 'Category not found.');

    res.json({
      success: true,
      message: 'Category updated.',
      data: { category },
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
      throw new ApiError(400, 'Invalid category ID.');
    }
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) throw new ApiError(404, 'Category not found.');
    res.json({ success: true, message: 'Category deleted.' });
  })
);

module.exports = router;
