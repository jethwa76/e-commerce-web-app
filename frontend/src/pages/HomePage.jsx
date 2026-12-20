import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/products?featured=true&limit=6'),
      api.get('/api/categories'),
    ])
      .then(([prodRes, catRes]) => {
        if (!active) return;
        setProducts(prodRes.data.data.products || []);
        setCategories((catRes.data.data.categories || []).slice(0, 4));
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Unable to load storefront catalog right now.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="max-w-7xl mx-auto sm:px-6 lg:px-8 sm:pt-6">
        <div className="bg-ink text-cream grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-6 p-8 sm:p-14 lg:p-16 flex flex-col justify-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-lime mb-4">
              The Curated Edit · 2026
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.05] mb-5">
              Objects made for <em className="text-lime italic">everyday joy.</em>
            </h1>
            <p className="text-cream/75 text-sm sm:text-base max-w-md leading-relaxed mb-8">
              Considered design, quietly better living. Discover audio, workspace, home, and travel essentials selected to last.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/products" className="btn-accent">
                Shop the collection <ArrowRight size={17} />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 border border-cream/30 text-cream px-5 py-3 text-sm font-semibold hover:bg-cream/10 transition-colors"
              >
                Our story
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[500px]">
            <img
              src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=85"
              alt="Warm minimalist living room interior featuring curated objects"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Categories Highlight */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="eyebrow mb-1.5">Browse by department</p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium">Shop categories</h2>
            </div>
            <Link
              to="/products"
              className="text-sm font-medium inline-flex items-center gap-1 border-b border-ink pb-0.5 hover:opacity-70"
            >
              View all <ArrowRight size={15} />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {categories.map((cat) => (
              <Link
                key={cat.slug || cat.name}
                to={`/products?category=${encodeURIComponent(cat.name)}`}
                className="group relative aspect-[4/3] overflow-hidden bg-ink"
              >
                {cat.image && (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-90"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent flex flex-col justify-end p-5 text-cream">
                  <span className="font-serif text-xl sm:text-2xl">{cat.name}</span>
                  {typeof cat.productCount === 'number' && (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-cream/75 mt-0.5">
                      {cat.productCount} {cat.productCount === 1 ? 'item' : 'items'}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="eyebrow mb-1.5">Fresh finds</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium">Made to be used</h2>
          </div>
          <Link
            to="/products"
            className="text-sm font-medium inline-flex items-center gap-1 border-b border-ink pb-0.5 hover:opacity-70"
          >
            Explore shop <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={6} />
        ) : error ? (
          <EmptyState
            title="Storefront API unavailable"
            description={error}
            actionLabel="Retry"
            onAction={() => window.location.reload()}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Benefits Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
        <div className="border-y border-line py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-sage/60 flex items-center justify-center shrink-0">
              <Truck size={20} />
            </div>
            <div>
              <h3 className="font-semibold mb-1">Free standard delivery</h3>
              <p className="text-sm text-muted leading-relaxed">
                Complimentary tracked shipping on every order above ₹2,000 across India.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-sage/60 flex items-center justify-center shrink-0">
              <RotateCcw size={20} />
            </div>
            <div>
              <h3 className="font-semibold mb-1">30-day easy returns</h3>
              <p className="text-sm text-muted leading-relaxed">
                Changed your mind? Cancel early orders directly from your account or return within 30 days.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-sage/60 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 className="font-semibold mb-1">Verified server-side pricing</h3>
              <p className="text-sm text-muted leading-relaxed">
                All prices, coupons, taxes, and stock counts are validated securely on checkout.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Promo Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="bg-sage/60 border border-line p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="eyebrow mb-2">New member perk</p>
            <h2 className="font-serif text-3xl font-medium mb-2">
              Save 10% on your first order
            </h2>
            <p className="text-sm text-muted max-w-lg">
              Apply code <strong className="font-mono text-ink bg-white px-2 py-0.5 border border-line">WELCOME10</strong> at checkout on orders above ₹999 (up to ₹500 off).
            </p>
          </div>
          <Link to="/products" className="btn-primary shrink-0">
            Start shopping <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
