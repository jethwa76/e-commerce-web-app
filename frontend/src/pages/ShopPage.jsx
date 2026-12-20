import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || '';
  const initialSort = searchParams.get('sort') || 'newest';
  const initialPage = Number(searchParams.get('page')) || 1;
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialInStock = searchParams.get('inStock') === 'true';

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(initialSort);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [inStockOnly, setInStockOnly] = useState(initialInStock);
  const [page, setPage] = useState(initialPage);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync URL search query changes initiated from header quick search.
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlCategory = searchParams.get('category') || '';
    setSearchInput(urlSearch);
    setDebouncedSearch(urlSearch);
    if (urlCategory !== category) setCategory(urlCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get('search'), searchParams.get('category')]);

  // Debounce search typing to reduce unnecessary API calls.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '9');
    params.set('sort', sort);
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (category) params.set('category', category);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (inStockOnly) params.set('inStock', 'true');

    // Reflect filter state in URL for shareable links.
    const urlParams = new URLSearchParams(params);
    urlParams.delete('limit');
    if (page === 1) urlParams.delete('page');
    if (sort === 'newest') urlParams.delete('sort');
    setSearchParams(urlParams, { replace: true });

    api
      .get(`/api/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        const data = res.data.data;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        setCategories(data.categories || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load products.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, category, sort, maxPrice, inStockOnly, page, setSearchParams]);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('');
    setSort('newest');
    setMaxPrice('');
    setInStockOnly(false);
    setPage(1);
  };

  const hasFilters = Boolean(debouncedSearch || category || maxPrice || inStockOnly || sort !== 'newest');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-2">The Shop</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium">Explore the edit</h1>
          <p className="text-sm text-muted mt-2">
            {loading ? 'Loading catalog...' : `${pagination.total} curated item${pagination.total === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products, brands..."
            aria-label="Search products"
            className="input-field pl-10 pr-9"
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchInput('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
        <button
          type="button"
          onClick={() => {
            setCategory('');
            setPage(1);
          }}
          className={`shrink-0 px-3.5 py-2 text-xs font-medium border transition-colors ${
            !category
              ? 'bg-ink text-cream border-ink'
              : 'bg-white text-ink border-line hover:border-ink'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
            className={`shrink-0 px-3.5 py-2 text-xs font-medium border transition-colors ${
              category === cat
                ? 'bg-ink text-cream border-ink'
                : 'bg-white text-ink border-line hover:border-ink'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-3.5 mb-8">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="inline-flex items-center gap-1.5 text-muted text-xs font-mono uppercase tracking-wider">
            <SlidersHorizontal size={14} /> Filters
          </span>
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm">
            <span className="text-muted">Max price:</span>
            <select
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              className="border border-line bg-white px-2.5 py-1.5 text-xs sm:text-sm focus:border-ink focus:outline-none"
            >
              <option value="">Any price</option>
              <option value="1500">Under ₹1,500</option>
              <option value="2500">Under ₹2,500</option>
              <option value="4000">Under ₹4,000</option>
              <option value="6000">Under ₹6,000</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-ink w-4 h-4"
            />
            <span>In stock only</span>
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs underline text-muted hover:text-ink"
            >
              Reset all
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm">
          <span className="text-muted">Sort:</span>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="border border-line bg-white px-3 py-1.5 text-xs sm:text-sm focus:border-ink focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to high</option>
            <option value="price-desc">Price: High to low</option>
            <option value="rating">Highest rated</option>
            <option value="name">Name: A–Z</option>
          </select>
        </label>
      </div>

      {/* Results */}
      {loading ? (
        <ProductGridSkeleton count={6} />
      ) : error ? (
        <EmptyState
          title="Could not load catalog"
          description={error}
          actionLabel="Try again"
          onAction={clearFilters}
        />
      ) : products.length === 0 ? (
        <EmptyState
          title="No pieces matched your filters"
          description="Try broadening your search keywords, changing categories, or removing price filters."
          actionLabel="Clear filters"
          onAction={clearFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            onPageChange={(next) => {
              setPage(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}
    </div>
  );
}
