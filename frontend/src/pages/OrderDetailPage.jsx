import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, XCircle } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { ORDER_STEPS, formatDateTime, formatMoney } from '../lib/format';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { DetailSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/api/orders/${id}`)
      .then((res) => {
        if (!active) return;
        setOrder(res.data.data.order);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Order not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await api.post(`/api/orders/${order._id}/cancel`, {
        reason: 'Cancelled by customer from order details page',
      });
      setOrder(res.data.data.order);
      toast('Order cancelled and stock restored.');
      setConfirmOpen(false);
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not cancel order.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Order not found"
          description={error}
          actionLabel="Back to orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  const stepIndex = ORDER_STEPS.indexOf(order.status);
  const isCancelled = order.status === 'CANCELLED' || order.status === 'REFUNDED';
  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div>
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-4"
        >
          <ArrowLeft size={16} /> Back to my orders
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow mb-1">Order {order.orderNumber}</p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium">Order details</h1>
            <p className="text-xs text-muted mt-1">Placed on {formatDateTime(order.createdAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            {canCancel && (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="btn-outline py-1.5 px-3 text-xs text-rose-700 border-rose-300 hover:bg-rose-50"
              >
                <XCircle size={14} /> Cancel order
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Visual Status Stepper */}
      <section className="card p-6 sm:p-8">
        <h2 className="font-mono text-[11px] uppercase tracking-widest text-muted mb-5">
          Delivery progress
        </h2>
        {isCancelled ? (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 p-4 text-sm">
            This order was <strong>{order.status.toLowerCase()}</strong>.
            {order.cancelReason && <span className="block text-xs mt-1">Reason: {order.cancelReason}</span>}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            {ORDER_STEPS.map((step, idx) => {
              const reached = stepIndex >= idx;
              return (
                <div key={step} className="flex flex-col items-start sm:items-center text-left sm:text-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs font-mono ${
                      reached
                        ? 'bg-ink text-lime border-ink'
                        : 'bg-cream text-muted border-line'
                    }`}
                  >
                    {reached ? <CheckCircle2 size={16} /> : idx + 1}
                  </div>
                  <span className={`text-[11px] font-medium ${reached ? 'text-ink' : 'text-muted'}`}>
                    {step.replace(/_/g, ' ')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Items */}
        <section className="lg:col-span-7 card p-6 space-y-4">
          <h2 className="font-serif text-2xl font-medium">Items</h2>
          <div className="divide-y divide-line">
            {order.items?.map((item, idx) => (
              <div key={idx} className="py-4 flex items-center gap-4">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-16 h-16 object-cover bg-cream-dark border border-line shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/products/${item.slug || item.product}`}
                    className="font-semibold text-sm hover:underline line-clamp-1"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-muted font-mono">
                    {item.sku} · {formatMoney(item.unitPrice)} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-sm shrink-0">{formatMoney(item.finalPrice)}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Summary & Address */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="card p-6 space-y-3 text-sm">
            <h2 className="font-serif text-xl font-medium mb-2">Payment summary</h2>
            {order.paymentNote && (
              <p className="text-xs text-muted bg-cream border border-line px-3 py-2">
                {order.paymentNote}
              </p>
            )}
            <dl className="space-y-2 pt-2">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatMoney(order.totals?.subtotal)}</dd>
              </div>
              {order.totals?.discount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <dt>Discount ({order.couponCode})</dt>
                  <dd>−{formatMoney(order.totals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd>{order.totals?.shipping === 0 ? 'Free' : formatMoney(order.totals?.shipping)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Tax</dt>
                <dd>{formatMoney(order.totals?.tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 font-bold text-base">
                <dt>Total</dt>
                <dd>{formatMoney(order.totals?.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="card p-6 text-sm space-y-1.5">
            <h2 className="font-serif text-xl font-medium flex items-center gap-2 mb-2">
              <MapPin size={17} /> Delivery address
            </h2>
            <p className="font-semibold">{order.shippingAddress?.name}</p>
            <p className="text-muted">{order.shippingAddress?.line1}</p>
            {order.shippingAddress?.line2 && (
              <p className="text-muted">{order.shippingAddress.line2}</p>
            )}
            <p className="text-muted">
              {order.shippingAddress?.city}, {order.shippingAddress?.state}{' '}
              {order.shippingAddress?.postalCode}
            </p>
            <p className="text-muted">{order.shippingAddress?.country}</p>
            {order.shippingAddress?.phone && (
              <p className="text-muted font-mono text-xs pt-1">{order.shippingAddress.phone}</p>
            )}
          </div>
        </aside>
      </div>

      {/* Timeline Log */}
      {order.timeline?.length > 0 && (
        <section className="card p-6">
          <h2 className="font-serif text-xl font-medium mb-4">Status timeline</h2>
          <ol className="space-y-3 border-l border-line pl-5">
            {[...order.timeline].reverse().map((event, idx) => (
              <li key={idx} className="relative text-sm">
                <span className="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full bg-ink" />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-semibold uppercase">{event.status}</span>
                  <span className="text-xs text-muted font-mono">{formatDateTime(event.at)}</span>
                </div>
                {event.note && <p className="text-xs text-muted mt-0.5">{event.note}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel this order?"
        message="This will cancel your order and automatically return the items to inventory. This action cannot be undone."
        confirmLabel="Yes, cancel order"
        destructive
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
