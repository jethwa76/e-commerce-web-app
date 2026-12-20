const { z } = require('zod');

const safeUrl = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/'),
    'Must be a valid HTTP(S) URL or relative path.'
  );

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain a letter.')
    .regex(/[0-9]/, 'Password must contain a number.'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100).optional(),
  phone: z.string().trim().max(20).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain a letter.')
    .regex(/[0-9]/, 'Password must contain a number.'),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  line1: z.string().trim().min(3, 'Street address is required.').max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, 'City is required.').max(80),
  state: z.string().trim().min(2, 'State is required.').max(80),
  postalCode: z.string().trim().min(4, 'Postal code is required.').max(20),
  country: z.string().trim().min(2).max(60).default('India'),
  isDefault: z.boolean().optional(),
});

const productCreateSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required.').max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(4000),
  category: z.string().trim().min(2, 'Category is required.').max(60),
  brand: z.string().trim().min(1, 'Brand is required.').max(80),
  price: z.coerce.number().positive('Price must be greater than zero.'),
  originalPrice: z.coerce.number().positive().optional().nullable(),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative.'),
  sku: z.string().trim().min(2, 'SKU is required.').max(40).toUpperCase(),
  image: safeUrl.refine((v) => v.length > 0, 'Primary image URL is required.'),
  images: z.array(safeUrl).optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  specifications: z.record(z.string()).optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
});

const productUpdateSchema = productCreateSchema.partial();

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required.').max(60),
  slug: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional(),
  image: safeUrl.optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.coerce.number().int().optional(),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(2, 'Review title is required.').max(120),
  comment: z.string().trim().min(10, 'Review comment must be at least 10 characters.').max(1500),
});

const couponSchema = z.object({
  code: z.string().trim().min(3, 'Coupon code must be at least 3 characters.').max(32).toUpperCase(),
  description: z.string().trim().max(200).optional(),
  type: z.enum(['PERCENT', 'FIXED']),
  value: z.coerce.number().positive('Discount value must be greater than zero.'),
  minOrderAmount: z.coerce.number().min(0).optional().default(0),
  maxDiscount: z.coerce.number().positive().optional().nullable(),
  usageLimit: z.coerce.number().int().positive().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

const orderCreateSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Product ID is required.'),
        quantity: z.coerce.number().int().positive().max(50),
      })
    )
    .min(1, 'Your order must include at least one item.'),
  shippingAddress: z.object({
    name: z.string().trim().min(2, 'Recipient name is required.').max(100),
    phone: z.string().trim().max(20).optional().default(''),
    line1: z.string().trim().min(3, 'Street address is required.').max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2, 'City is required.').max(80),
    state: z.string().trim().min(2, 'State is required.').max(80),
    postalCode: z.string().trim().min(4, 'Postal code is required.').max(20),
    country: z.string().trim().min(2).max(60).default('India'),
  }),
  couponCode: z.string().trim().max(32).optional().nullable(),
  paymentMethod: z.enum(['COD', 'DEMO_CARD', 'DEMO_UPI']).optional().default('COD'),
});

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(240).optional(),
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(100),
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  subject: z.string().trim().min(3, 'Subject is required.').max(150),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(3000),
});

module.exports = {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  changePasswordSchema,
  addressSchema,
  productCreateSchema,
  productUpdateSchema,
  categorySchema,
  reviewSchema,
  couponSchema,
  orderCreateSchema,
  orderStatusSchema,
  contactSchema,
  ORDER_STATUSES,
};
