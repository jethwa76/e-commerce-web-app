const config = require('../config/env');
const Coupon = require('../models/Coupon');

/**
 * Trusted server-side order pricing calculation.
 * Never accepts prices, discounts, tax, or totals from client input.
 */
async function calculateOrderTotals(items, couponCode = null, session = null) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  let discount = 0;
  let appliedCoupon = null;

  if (couponCode) {
    const query = Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    if (session) query.session(session);
    const coupon = await query;
    if (!coupon) {
      return { error: 'Coupon code not found.' };
    }
    const check = coupon.calculateDiscount(subtotal);
    if (!check.valid) {
      return { error: check.reason };
    }
    discount = check.discount;
    appliedCoupon = coupon;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shipping = discountedSubtotal >= config.freeShippingThreshold ? 0 : config.flatShippingFee;
  const tax = Math.round(discountedSubtotal * config.taxRate);
  const total = discountedSubtotal + shipping + tax;

  return {
    totals: { subtotal, shipping, tax, discount, total },
    coupon: appliedCoupon,
  };
}

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `SS-${datePart}-${randomPart}`;
}

module.exports = { calculateOrderTotals, generateOrderNumber };
