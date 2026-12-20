import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { discountPercent, formatDate, formatMoney } from '../lib/format';
import ProductCard from '../components/ProductCard';
import { DetailSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQty(1);

    api
      .get(`/api/products/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!active) return;
        const data = res.data.data;
        setProduct(data.product);
        setRelated(data.related || []);
        setReviews(data.reviews || []);
        setActiveImage(data.product?.images?.[0] || data.product?.image || '');
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Product not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const res = await api.post(`/api/products/${product._id || product.id}/reviews`, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      const newReview = res.data.data.review;
      setReviews((prev) => {
        const withoutMine = prev.filter((r) => String(r._id) !== String(newReview._id));
        return [newReview, ...withoutMine];
      });
      setProduct((prev) => ({
        ...prev,
        rating: res.data.data.rating,
        reviewCount: res.data.data.reviewCount,
      }));
      setReviewTitle('');
      setReviewComment('');
      setRating(5);
      toast('Your review has been published!');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not submit review.'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="Product not found"
          description={error || 'This item may have been removed or renamed.'}
          actionLabel="Back to shop"
          actionTo="/products"
        />
      </div>
    );
  }

  const gallery = product.images?.length ? product.images : [product.image];
  const off = discountPercent(product.price, product.originalPrice);
  const wished = isWishlisted(product);
  const specs = Object.entries(product.specifications || {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-8"
      >
        <ArrowLeft size={16} /> Back to shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-cream-dark aspect-[4/3.6] overflow-hidden border border-line/60">
            <img
              src={activeImage || product.image}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  aria-label={`View image ${idx + 1}`}
                  className={`w-20 h-20 shrink-0 overflow-hidden border-2 transition-colors ${
                    activeImage === imgUrl ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt={`${product.name} preview ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-5 flex flex-col">
          <p className="eyebrow mb-2">
            {product.brand} · {product.category}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium leading-tight mb-3">
            {product.name}
          </h1>

          <div className="flex items-center gap-2 text-sm mb-5">
            <div className="flex items-center text-emerald-800 gap-1">
              <Star size={16} fill="currentColor" />
              <span className="font-semibold">{product.rating || 'New'}</span>
            </div>
            <span className="text-muted">·</span>
            <a href="#reviews" className="text-muted hover:text-ink underline underline-offset-4">
              {product.reviewCount || reviews.length} review{(product.reviewCount || reviews.length) === 1 ? '' : 's'}
            </a>
            <span className="text-muted">·</span>
            <span className="font-mono text-xs text-muted">{product.sku}</span>
          </div>

          <div className="flex items-baseline gap-3 mb-5">
            <span className="text-3xl font-bold">{formatMoney(product.price)}</span>
            {product.originalPrice > product.price && (
              <>
                <del className="text-lg text-muted">{formatMoney(product.originalPrice)}</del>
                <span className="bg-lime text-ink font-mono text-[11px] font-medium px-2 py-0.5 uppercase">
                  Save {off}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm sm:text-base text-muted leading-relaxed mb-6">
            {product.description}
          </p>

          <p
            className={`text-sm font-medium mb-6 ${
              product.stock === 0
                ? 'text-rose-700'
                : product.stock < 10
                ? 'text-amber-700'
                : 'text-emerald-800'
            }`}
          >
            {product.stock === 0
              ? 'Out of stock'
              : product.stock < 10
              ? `Low stock · only ${product.stock} left`
              : `In stock (${product.stock} available) · ready to ship`}
          </p>

          {/* Quantity & Actions */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="inline-flex items-center border border-ink/25 bg-white justify-between sm:w-32">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 hover:bg-cream disabled:opacity-40"
              >
                <Minus size={15} />
              </button>
              <span className="font-mono text-sm font-medium">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= product.stock}
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                className="p-3 hover:bg-cream disabled:opacity-40"
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, qty)}
              className="btn-primary flex-1"
            >
              <ShoppingBag size={17} />
              {product.stock <= 0 ? 'Out of stock' : 'Add to bag'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
              className="btn-outline px-4"
            >
              <Heart size={18} fill={wished ? 'currentColor' : 'none'} className={wished ? 'text-rose-600' : ''} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs text-muted bg-white border border-line/70 p-4 mb-6">
            <div className="flex items-center gap-2">
              <Truck size={15} className="text-ink shrink-0" />
              <span>Free delivery over ₹2,000</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-ink shrink-0" />
              <span>30-day returns & warranty</span>
            </div>
          </div>

          {specs.length > 0 && (
            <div className="border-t border-line">
              <h2 className="font-mono text-[11px] uppercase tracking-widest text-muted py-3">
                Specifications
              </h2>
              <dl className="divide-y divide-line border-t border-line text-sm">
                {specs.map(([key, val]) => (
                  <div key={key} className="flex justify-between gap-4 py-3">
                    <dt className="font-medium text-ink">{key}</dt>
                    <dd className="text-muted text-right">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <section id="reviews" className="mt-20 pt-14 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-2">Customer feedback</p>
          <h2 className="font-serif text-3xl font-medium mb-4">Reviews</h2>
          <p className="text-sm text-muted mb-6">
            Average rating <strong className="text-ink">{product.rating || '—'}</strong> across{' '}
            {reviews.length} customer review{reviews.length === 1 ? '' : 's'}.
          </p>

          {isAuthenticated ? (
            <form onSubmit={handleReviewSubmit} className="card p-6 space-y-4">
              <h3 className="font-semibold text-base">Write a review</h3>
              <div>
                <span className="text-xs text-muted block mb-1.5">Your rating</span>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} stars`}
                      onClick={() => setRating(star)}
                      className="p-1 text-emerald-800 hover:scale-110 transition-transform"
                    >
                      <Star size={22} fill={star <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-medium">Headline</span>
                <input
                  required
                  minLength={2}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Sum up your experience"
                  className="input-field"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium">Details</span>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="What stood out about the build, comfort, or quality?"
                  className="input-field resize-none"
                />
              </label>
              <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                {submittingReview ? 'Submitting...' : 'Publish review'}
              </button>
            </form>
          ) : (
            <div className="card p-6 text-sm text-muted space-y-3">
              <p>Sign in to share a review for this product.</p>
              <Link to="/login" className="btn-outline py-2 px-4 inline-flex">
                Sign in to review
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Be the first to share what you think about this piece."
            />
          ) : (
            reviews.map((rev) => (
              <article key={rev._id} className="card p-6">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <div className="flex items-center gap-1 text-emerald-800 mb-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={14} fill={i < rev.rating ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                    <h4 className="font-semibold text-base">{rev.title}</h4>
                  </div>
                  <span className="text-xs text-muted font-mono shrink-0">
                    {formatDate(rev.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-muted leading-relaxed mb-3">{rev.comment}</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-ink">{rev.userName}</span>
                  {rev.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-emerald-800 font-mono text-[10px] uppercase">
                      <CheckCircle2 size={12} /> Verified Buyer
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-14 border-t border-line">
          <div className="mb-8">
            <p className="eyebrow mb-1.5">More from {product.category}</p>
            <h2 className="font-serif text-3xl font-medium">You may also like</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item._id || item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
