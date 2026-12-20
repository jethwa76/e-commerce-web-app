import React from 'react';
import { formatMoney } from '../lib/format';

export default function SalesChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-muted bg-cream/60 border border-dashed border-line">
        No order activity recorded in the last 30 days.
      </div>
    );
  }

  const maxRev = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="space-y-3">
      <div className="h-56 flex items-end gap-2 px-2 pt-6 pb-2 border-b border-line bg-cream/40 overflow-x-auto">
        {data.map((point) => {
          const pct = Math.max(8, Math.round((point.revenue / maxRev) * 100));
          return (
            <div
              key={point._id}
              className="flex-1 min-w-[34px] flex flex-col items-center justify-end h-full group"
              title={`${point._id}: ${formatMoney(point.revenue)} (${point.orders} orders)`}
            >
              <span className="text-[10px] font-mono text-muted opacity-0 group-hover:opacity-100 transition-opacity mb-1 whitespace-nowrap">
                {formatMoney(point.revenue)}
              </span>
              <div
                className="w-full max-w-[44px] bg-ink group-hover:bg-lime transition-colors"
                style={{ height: `${pct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[11px] font-mono text-muted px-2">
        <span>{data[0]?._id}</span>
        <span>{data[data.length - 1]?._id}</span>
      </div>
    </div>
  );
}
