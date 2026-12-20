import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted mb-3">Error 404</p>
      <h1 className="font-serif text-5xl sm:text-6xl font-medium mb-4">Page not found</h1>
      <p className="text-sm sm:text-base text-muted mb-8">
        The page you are looking for might have been moved, renamed, or doesn’t exist.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          <ArrowLeft size={16} /> Back home
        </Link>
        <Link to="/products" className="btn-outline">
          Browse shop
        </Link>
      </div>
    </div>
  );
}
