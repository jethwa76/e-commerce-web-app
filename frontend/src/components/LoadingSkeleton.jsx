import React from 'react';

export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card overflow-hidden">
          <div className="skeleton aspect-[4/3.6] w-full" />
          <div className="p-5 space-y-3">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-1/4" />
            <div className="skeleton h-5 w-1/3 mt-2" />
            <div className="skeleton h-10 w-full mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
      <div className="skeleton aspect-square w-full" />
      <div className="space-y-4">
        <div className="skeleton h-3 w-1/4" />
        <div className="skeleton h-10 w-3/4" />
        <div className="skeleton h-4 w-1/3" />
        <div className="skeleton h-8 w-1/4 mt-4" />
        <div className="skeleton h-24 w-full mt-4" />
        <div className="skeleton h-12 w-full mt-6" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="space-y-2.5 py-2">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="skeleton h-8 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
