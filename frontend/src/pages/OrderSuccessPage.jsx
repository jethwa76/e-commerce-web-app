import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Package } from 'lucide-react';
import api from '../lib/api';
import { formatMoney } from '../lib/format';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);

  useEffect(() => {
    if (!order && orderId) {
      api
        .get(`/api/orders/${orderId}`)
        .then((res) => setOrder(res.data.data.order))
        .catch(() => {});
    }
  }, [order, orderId]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20">
      <div className="card p-8 sm:p-12 text-center">
        <div className="w-16 h-16 rounded-full bg-lime/40 text-ink flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 size={32} />
        </div>
        <p className="eyebrow mb-2">Order confirmed</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium mb-3">
          Thank you for shopping with us
        </h1>
        <p className="text-sm text-muted max-w-md mx-auto mb-6">
          {order
            ? `We've received order ${order.orderNumber}. You can track every stage of delivery from your account.`
            : 'Your order has been placed successfully.'}
        </p>

        {order && (
          <div className="bg-cream border border-line p-5 text-left space-y-4 mb-8">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
              <div>
                <p className="text-[11px] font-mono text-muted uppercase">Order number</p>
                <p className="font-mono font-semibold">{order.orderNumber}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
            </div>

            {order.paymentNote && (
              <p className="text-xs text-muted bg-white border border-line px-3 py-2">
                {order.paymentNote}
              </p>
            )}

            <div className="space-y-2 text-sm">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span className="truncate">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-medium shrink-0">{formatMoney(item.finalPrice)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-line pt-3 flex justify-between font-bold">
              <span>Total</span>
              <span>{formatMoney(order.totals?.total)}</span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {order && (
            <Link to={`/orders/${order._id}`} className="btn-primary">
              <Package size={16} /> Track order
            </Link>
          )}
          <Link to="/products" className="btn-outline">
            Continue shopping <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
