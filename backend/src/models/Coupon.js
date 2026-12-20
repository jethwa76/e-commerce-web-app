const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 32,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    type: { type: String, enum: ['PERCENT', 'FIXED'], required: true },
    value: { type: Number, required: true, min: 0.01 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0, default: null },
    usageLimit: { type: Number, min: 1, default: null },
    usedCount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

couponSchema.methods.calculateDiscount = function calculateDiscount(subtotal) {
  if (!this.isActive) return { valid: false, reason: 'Coupon is inactive.' };
  if (this.expiresAt && new Date(this.expiresAt) < new Date()) {
    return { valid: false, reason: 'Coupon has expired.' };
  }
  if (this.usageLimit && this.usedCount >= this.usageLimit) {
    return { valid: false, reason: 'Coupon usage limit has been reached.' };
  }
  if (subtotal < (this.minOrderAmount || 0)) {
    return {
      valid: false,
      reason: `Minimum order amount of ₹${this.minOrderAmount.toLocaleString('en-IN')} required.`,
    };
  }

  let discount = this.type === 'PERCENT' ? Math.round((subtotal * this.value) / 100) : Math.round(this.value);
  if (this.maxDiscount != null && discount > this.maxDiscount) {
    discount = Math.round(this.maxDiscount);
  }
  discount = Math.min(discount, subtotal);
  return { valid: true, discount };
};

module.exports = mongoose.model('Coupon', couponSchema);
