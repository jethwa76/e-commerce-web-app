import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatMoney, productIdOf } from '../lib/format';
import EmptyState from '../components/EmptyState';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useCart();

  if (wishlist.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save pieces you have your eye on and come back to them whenever you are ready."
          actionLabel="Discover products"
          actionTo="/products"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-10">
        <p className="eyebrow mb-2">Saved for later</p>
        <h1 className="font-serif text-4xl font-medium">
          Your wishlist ({wishlist.length})
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {wishlist.map((product) => {
          const id = productIdOf(product);
          return (
            <article key={id} className="card overflow-hidden flex flex-col">
              <Link to={`/products/${product.slug || id}`} className="aspect-[4/3.4] overflow-hidden bg-cream-dark">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </Link>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-muted mb-1">{product.brand}</p>
                <Link
                  to={`/products/${product.slug || id}`}
                  className="font-semibold text-base hover:underline mb-2"
                >
                  {product.name}
                </Link>
                <p className="font-bold text-base mb-4">{formatMoney(product.price)}</p>
                <div className="mt-auto flex gap-2">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => addToCart(product, 1)}
                    className="btn-primary flex-1 py-2.5 text-xs"
                  >
                    <ShoppingBag size={14} /> Move to bag
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${product.name} from wishlist`}
                    onClick={() => toggleWishlist(product)}
                    className="btn-outline px-3 py-2.5 text-rose-700 hover:bg-rose-50 hover:border-rose-300"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
