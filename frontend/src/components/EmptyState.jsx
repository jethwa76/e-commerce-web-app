import React from 'react';
import { Link } from 'react-router-dom';
import { PackageOpen } from 'lucide-react';

export default function EmptyState({
  icon: Icon = PackageOpen,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="text-center py-16 px-6 bg-white border border-line/70 flex flex-col items-center">
      <div className="w-14 h-14 rounded-full bg-cream flex items-center justify-center mb-4 text-ink/70">
        <Icon size={26} />
      </div>
      <h2 className="font-serif text-2xl font-medium mb-2">{title}</h2>
      {description && <p className="text-sm text-muted max-w-md mb-6 leading-relaxed">{description}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn-primary">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button type="button" onClick={onAction} className="btn-primary">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
