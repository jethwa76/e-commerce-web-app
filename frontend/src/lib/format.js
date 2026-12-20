export function formatMoney(amount = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export function discountPercent(price, originalPrice) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function productIdOf(product) {
  return product?._id || product?.id || '';
}

export const ORDER_STATUS_META = {
  PENDING: { label: 'Pending', className: 'bg-amber-100 text-amber-900 border-amber-200' },
  CONFIRMED: { label: 'Confirmed', className: 'bg-sky-100 text-sky-900 border-sky-200' },
  PROCESSING: { label: 'Processing', className: 'bg-indigo-100 text-indigo-900 border-indigo-200' },
  SHIPPED: { label: 'Shipped', className: 'bg-violet-100 text-violet-900 border-violet-200' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', className: 'bg-cyan-100 text-cyan-900 border-cyan-200' },
  DELIVERED: { label: 'Delivered', className: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  CANCELLED: { label: 'Cancelled', className: 'bg-rose-100 text-rose-900 border-rose-200' },
  REFUNDED: { label: 'Refunded', className: 'bg-stone-200 text-stone-800 border-stone-300' },
};

export const PAYMENT_STATUS_META = {
  PENDING: { label: 'Payment Pending (COD)', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  DEMO_PAID: { label: 'Demo Paid (Simulated)', className: 'bg-lime/40 text-ink border-lime' },
  PAID: { label: 'Paid', className: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  FAILED: { label: 'Failed', className: 'bg-rose-100 text-rose-900 border-rose-200' },
  REFUNDED: { label: 'Refunded', className: 'bg-stone-200 text-stone-800 border-stone-300' },
};

export const ORDER_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const FREE_SHIPPING_THRESHOLD = 2000;
export const FLAT_SHIPPING_FEE = 99;
export const TAX_RATE = 0.05;
