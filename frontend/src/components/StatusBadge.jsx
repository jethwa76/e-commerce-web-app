import React from 'react';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../lib/format';

export function OrderStatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status,
    className: 'bg-stone-100 text-stone-800 border-stone-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider border ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const meta = PAYMENT_STATUS_META[status] || {
    label: status,
    className: 'bg-stone-100 text-stone-800 border-stone-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-mono border ${meta.className}`}>
      {meta.label}
    </span>
  );
}
