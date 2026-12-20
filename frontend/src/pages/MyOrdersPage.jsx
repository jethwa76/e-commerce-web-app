import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { formatDate, formatMoney } from '../lib/format';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { TableSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/api/orders?page=${page}&limit=8`)
      .then((res) => {
        if (!active) return;
        setOrders(res.data.data.orders || []);
        setPagination(res.data.data.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Unable to load your orders.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-10">
        <p className="eyebrow mb-2">Order history</p>
        <h1 className="font-serif text-4xl font-medium">My orders</h1>
      </div>

      {loading ? (
        <div className="card p-6">
          <TableSkeleton rows={4} cols={4} />
        </div>
      ) : error ? (
        <EmptyState title="Could not load orders" description={error} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="Once you place an order, you can track its delivery status and timeline here."
          actionLabel="Start shopping"
          actionTo="/products"
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                  <div>
                    <span className="text-[11px] font-mono uppercase text-muted block">Order</span>
                    <span className="font-mono font-semibold">{order.orderNumber}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-mono uppercase text-muted block">Placed</span>
                    <span>{formatDate(order.createdAt)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-mono uppercase text-muted block">Total</span>
                    <span className="font-bold">{formatMoney(order.totals?.total)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {order.items?.slice(0, 4).map((item, i) => (
                    <img
                      key={i}
                      src={item.image}
                      alt={item.name}
                      title={`${item.name} × ${item.quantity}`}
                      className="w-12 h-12 object-cover bg-cream-dark border border-line shrink-0"
                    />
                  ))}
                  <span className="text-xs text-muted pl-1 whitespace-nowrap">
                    {order.items?.reduce((s, x) => s + x.quantity, 0)} item(s)
                  </span>
                </div>
                <Link
                  to={`/orders/${order._id}`}
                  className="btn-outline py-2 px-4 text-xs self-start sm:self-center"
                >
                  View details <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
