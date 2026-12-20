import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Banknote, CreditCard, Info, MapPin, ShieldCheck, Smartphone, Tag } from 'lucide-react';
import api, { getApiErrorMessage, getApiFieldErrors } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatMoney, productIdOf } from '../lib/format';
import EmptyState from '../components/EmptyState';

export default function CheckoutPage() {
  const { user, refreshUser } = useAuth();
  const { cart, summary, coupon, setCoupon, clearCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const savedAddresses = user?.addresses || [];
  const defaultAddress = savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;

  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddress?._id || 'new');
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [couponLoading, setCouponLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (selectedAddressId && selectedAddressId !== 'new') {
      const match = savedAddresses.find((a) => String(a._id) === String(selectedAddressId));
      if (match) {
        setForm({
          name: match.name || user?.name || '',
          phone: match.phone || user?.phone || '',
          line1: match.line1 || '',
          line2: match.line2 || '',
          city: match.city || '',
          state: match.state || '',
          postalCode: match.postalCode || '',
          country: match.country || 'India',
        });
      }
    }
  }, [selectedAddressId, savedAddresses, user]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    try {
      const res = await api.post('/api/coupons/validate', {
        code,
        subtotal: summary.subtotal,
      });
      setCoupon(res.data.data);
      toast(`Coupon ${res.data.data.code} applied!`);
    } catch (err) {
      setCoupon(null);
      toast(getApiErrorMessage(err, 'Invalid coupon code.'), 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});

    try {
      if (selectedAddressId === 'new' && saveAddress) {
        await api
          .post('/api/auth/addresses', { ...form, label: 'Saved Address' })
          .then(() => refreshUser())
          .catch(() => {});
      }

      const payload = {
        items: cart.map((item) => ({
          productId: productIdOf(item),
          quantity: item.quantity,
        })),
        shippingAddress: form,
        couponCode: coupon?.code || null,
        paymentMethod,
      };

      const res = await api.post('/api/orders', payload);
      const order = res.data.data.order;
      clearCart();
      toast('Order placed successfully!');
      navigate(`/order-success/${order._id}`, { state: { order }, replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not place your order.'));
      setFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Nothing to check out"
          description="Your shopping bag is currently empty."
          actionLabel="Browse products"
          actionTo="/products"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-10">
        <p className="eyebrow mb-2">Checkout</p>
        <h1 className="font-serif text-4xl font-medium">Delivery & payment</h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          {error && (
            <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {/* Shipping Address */}
          <section className="card p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <MapPin size={18} />
              <h2 className="font-serif text-2xl font-medium">Shipping address</h2>
            </div>

            {savedAddresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`border p-3.5 text-xs cursor-pointer transition-colors ${
                      String(selectedAddressId) === String(addr._id)
                        ? 'border-ink bg-cream'
                        : 'border-line hover:border-ink/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <input
                        type="radio"
                        name="savedAddress"
                        checked={String(selectedAddressId) === String(addr._id)}
                        onChange={() => setSelectedAddressId(addr._id)}
                        className="accent-ink"
                      />
                      <span className="font-semibold uppercase font-mono tracking-wider">
                        {addr.label}
                      </span>
                    </div>
                    <p className="text-ink font-medium">{addr.line1}</p>
                    <p className="text-muted">
                      {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                  </label>
                ))}
                <label
                  className={`border p-3.5 text-xs cursor-pointer flex items-center gap-2 transition-colors ${
                    selectedAddressId === 'new'
                      ? 'border-ink bg-cream'
                      : 'border-line hover:border-ink/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={selectedAddressId === 'new'}
                    onChange={() => {
                      setSelectedAddressId('new');
                      setForm({
                        name: user?.name || '',
                        phone: user?.phone || '',
                        line1: '',
                        line2: '',
                        city: '',
                        state: '',
                        postalCode: '',
                        country: 'India',
                      });
                    }}
                    className="accent-ink"
                  />
                  <span className="font-semibold">Use a new delivery address</span>
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-muted">Recipient name *</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
                {fieldErrors['shippingAddress.name'] && (
                  <span className="text-xs text-rose-700">{fieldErrors['shippingAddress.name'][0]}</span>
                )}
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-muted">Phone number</span>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="input-field"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted">Street address *</span>
              <input
                required
                value={form.line1}
                onChange={(e) => setForm({ ...form, line1: e.target.value })}
                placeholder="House number, street, locality"
                className="input-field"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted">Apartment / Landmark (optional)</span>
              <input
                value={form.line2}
                onChange={(e) => setForm({ ...form, line2: e.target.value })}
                placeholder="Flat, suite, or nearby landmark"
                className="input-field"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-muted">City *</span>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input-field"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-muted">State *</span>
                <input
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="input-field"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-muted">Postal code *</span>
                <input
                  required
                  value={form.postalCode}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  className="input-field"
                />
              </label>
            </div>

            {selectedAddressId === 'new' && (
              <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="accent-ink"
                />
                Save this address to my profile for future orders
              </label>
            )}
          </section>

          {/* Payment Method */}
          <section className="card p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <ShieldCheck size={18} />
              <h2 className="font-serif text-2xl font-medium">Payment method</h2>
            </div>

            <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 text-xs flex items-start gap-2.5">
              <Info size={16} className="shrink-0 mt-0.5" />
              <span>
                <strong>Portfolio Demo Mode:</strong> No live payment gateway is charged. Selecting Card or UPI uses a clearly labelled simulated payment status (<code className="font-mono">DEMO_PAID</code>).
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'COD', label: 'Cash on Delivery', desc: 'Pay at doorstep', icon: Banknote },
                { id: 'DEMO_UPI', label: 'UPI (Demo)', desc: 'Simulated instant confirmation', icon: Smartphone },
                { id: 'DEMO_CARD', label: 'Card (Demo)', desc: 'Simulated card flow', icon: CreditCard },
              ].map(({ id, label, desc, icon: Icon }) => (
                <label
                  key={id}
                  className={`border p-4 cursor-pointer flex flex-col gap-2 transition-colors ${
                    paymentMethod === id
                      ? 'border-ink bg-cream'
                      : 'border-line hover:border-ink/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon size={18} />
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === id}
                      onChange={() => setPaymentMethod(id)}
                      className="accent-ink"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{label}</p>
                    <p className="text-[11px] text-muted">{desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="bg-cream-dark border border-line p-6 sm:p-8 space-y-5 sticky top-24">
            <h2 className="font-serif text-2xl font-medium">Order summary</h2>

            <div className="divide-y divide-line max-h-64 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={productIdOf(item)} className="py-3 flex items-center gap-3 text-sm">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 object-cover bg-white shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-xs text-muted">Qty {item.quantity}</p>
                  </div>
                  <span className="font-semibold shrink-0">
                    {formatMoney(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-line pt-4">
              {coupon ? (
                <div className="flex items-center justify-between text-xs bg-white border border-ink/20 px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Tag size={13} className="text-emerald-700" /> {coupon.code} applied
                  </span>
                  <button
                    type="button"
                    onClick={() => setCoupon(null)}
                    className="underline text-muted hover:text-ink"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code"
                    className="input-field py-2 text-xs font-mono uppercase"
                  />
                  <button
                    type="button"
                    disabled={couponLoading}
                    onClick={handleApplyCoupon}
                    className="btn-outline py-2 px-3 text-xs bg-white shrink-0"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            <dl className="space-y-2 text-sm border-t border-line pt-4">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatMoney(summary.subtotal)}</dd>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <dt>Discount</dt>
                  <dd>−{formatMoney(summary.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd>{summary.shipping === 0 ? 'Free' : formatMoney(summary.shipping)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Tax (5%)</dt>
                <dd>{formatMoney(summary.tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-bold">
                <dt>Total</dt>
                <dd>{formatMoney(summary.total)}</dd>
              </div>
            </dl>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
              {submitting ? 'Placing order...' : `Place order · ${formatMoney(summary.total)}`}
              <ArrowRight size={16} />
            </button>

            <p className="text-[11px] text-muted text-center">
              By placing this order you agree to our{' '}
              <Link to="/faq" className="underline">
                return & shipping policy
              </Link>
              . Totals are recalculated securely on the server.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
