import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { discountPercent, formatMoney } from '../lib/format';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const wished = isWishlisted(product);
  const off = discountPercent(product.price, product.originalPrice);
  const detailPath = `/products/${product.slug || product.id || product._id}`;

  return (
    <article className="group card flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative overflow-hidden bg-cream-dark aspect-[4/3.6]">
        <Link to={detailPath} className="block w-full h-full">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {off > 0 && (
            <span className="bg-lime text-ink font-mono text-[10px] font-medium px-2 py-0.5 uppercase tracking-wider">
              {off}% off
            </span>
          )}
          {product.stock === 0 && (
            <span className="bg-ink text-cream font-mono text-[10px] px-2 py-0.5 uppercase tracking-wider">
              Sold out
            </span>
          )}
          {product.stock > 0 && product.stock < 10 && (
            <span className="bg-amber-100 text-amber-900 font-mono text-[10px] px-2 py-0.5">
              Only {product.stock} left
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm transition-colors text-ink"
        >
          <Heart size={17} fill={wished ? 'currentColor' : 'none'} className={wished ? 'text-rose-600' : ''} />
        </button>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-muted mb-1">
          <span className="truncate">{product.brand}</span>
          <span className="font-mono text-[10px] uppercase tracking-wider">{product.category}</span>
        </div>

        <Link to={detailPath} className="hover:underline underline-offset-4">
          <h3 className="font-semibold text-[15px] leading-snug line-clamp-1 mb-1.5">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center gap-1 text-xs text-emerald-800 mb-3">
          <Star size={14} fill="currentColor" />
          <span className="font-medium">{product.rating || 'New'}</span>
          <span className="text-muted">({product.reviewCount || 0})</span>
        </div>

        <div className="mt-auto">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-base font-bold">{formatMoney(product.price)}</span>
            {product.originalPrice > product.price && (
              <del className="text-xs text-muted">{formatMoney(product.originalPrice)}</del>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
            className="btn-primary w-full py-2.5 text-xs sm:text-sm"
          >
            {product.stock <= 0 ? (
              'Out of stock'
            ) : (
              <>
                Add to bag <Plus size={15} />
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
