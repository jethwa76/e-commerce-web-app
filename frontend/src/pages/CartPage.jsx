import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { FREE_SHIPPING_THRESHOLD, formatMoney, productIdOf } from '../lib/format';
import EmptyState from '../components/EmptyState';

export default function CartPage() {
  const { cart, summary, coupon, setCoupon, updateQuantity, removeFromCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await api.post('/api/coupons/validate', {
        code,
        subtotal: summary.subtotal,
      });
      setCoupon(res.data.data);
      toast(`Coupon ${res.data.data.code} applied!`);
    } catch (err) {
      setCoupon(null);
      setCouponError(getApiErrorMessage(err, 'Invalid coupon code.'));
    } finally {
      setCouponLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your bag is empty"
          description="Explore our curated collection of everyday essentials and add something you love."
          actionLabel="Explore shop"
          actionTo="/products"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-10">
        <p className="eyebrow mb-2">Your bag</p>
        <h1 className="font-serif text-4xl font-medium">
          {summary.itemCount} considered item{summary.itemCount === 1 ? '' : 's'}
        </h1>
      </div>

      {summary.remainingForFreeShipping > 0 && (
        <div className="mb-8 bg-sage/50 border border-line px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            Add <strong>{formatMoney(summary.remainingForFreeShipping)}</strong> more to unlock{' '}
            <strong>free shipping</strong> (orders above {formatMoney(FREE_SHIPPING_THRESHOLD)}).
          </span>
          <Link to="/products" className="text-xs font-medium underline">
            Keep browsing
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => {
            const id = productIdOf(item);
            return (
              <div
                key={id}
                className="card p-4 sm:p-5 grid grid-cols-[80px_1fr_auto] sm:grid-cols-[96px_1fr_auto_auto_auto] gap-x-4 gap-y-3 items-center"
              >
                <Link
                  to={`/products/${item.slug || id}`}
                  className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-cream-dark overflow-hidden row-span-2 sm:row-span-1"
                >
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </Link>

                <div className="min-w-0">
                  <p className="text-xs text-muted">{item.brand}</p>
                  <Link
                    to={`/products/${item.slug || id}`}
                    className="font-semibold text-sm sm:text-base hover:underline line-clamp-1"
                  >
                    {item.name}
                  </Link>
                  <p className="text-sm font-semibold mt-1">{formatMoney(item.price)}</p>
                  {item.stock < 10 && (
                    <p className="text-[11px] text-amber-700 font-mono mt-0.5">
                      {item.stock} left in stock
                    </p>
                  )}
                </div>

                <div className="col-start-2 sm:col-start-auto justify-self-start inline-flex items-center border border-line bg-cream/40">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() => updateQuantity(id, item.quantity - 1)}
                    className="p-2 hover:bg-cream"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-9 text-center text-sm font-mono">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    disabled={item.quantity >= item.stock}
                    onClick={() => updateQuantity(id, item.quantity + 1)}
                    className="p-2 hover:bg-cream disabled:opacity-40"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="text-right hidden sm:block min-w-[84px]">
                  <p className="font-bold text-sm">{formatMoney(item.price * item.quantity)}</p>
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeFromCart(id)}
                  className="col-start-3 row-start-1 sm:col-start-auto sm:row-start-auto p-2 text-muted hover:text-rose-700 transition-colors"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-cream-dark border border-line p-6 space-y-5">
            <h2 className="font-serif text-2xl font-medium">Order summary</h2>

            {/* Coupon Form */}
            {coupon ? (
              <div className="flex items-center justify-between gap-2 bg-white border border-ink/20 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono font-medium">
                  <Tag size={13} className="text-emerald-700" /> {coupon.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCoupon(null);
                    setCouponInput('');
                    toast('Coupon removed.', 'info');
                  }}
                  aria-label="Remove coupon"
                  className="text-muted hover:text-ink"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      setCouponError('');
                    }}
                    placeholder="Coupon code (e.g. WELCOME10)"
                    className="input-field py-2 text-xs uppercase font-mono"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="btn-outline py-2 px-3 text-xs shrink-0 bg-white"
                  >
                    {couponLoading ? '...' : 'Apply'}
                  </button>
                </div>
                {couponError && <p className="text-xs text-rose-700">{couponError}</p>}
              </form>
            )}

            <dl className="space-y-2.5 text-sm border-t border-line pt-4">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium">{formatMoney(summary.subtotal)}</dd>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <dt>Discount ({coupon?.code})</dt>
                  <dd className="font-medium">−{formatMoney(summary.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="font-medium">
                  {summary.shipping === 0 ? 'Free' : formatMoney(summary.shipping)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Estimated tax (5%)</dt>
                <dd className="font-medium">{formatMoney(summary.tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
                <dt>Estimated total</dt>
                <dd>{formatMoney(summary.total)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="btn-primary w-full"
            >
              Proceed to checkout <ArrowRight size={16} />
            </button>

            <p className="text-[11px] text-muted text-center">
              Final prices, taxes, and discounts are verified securely on the server at checkout.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
