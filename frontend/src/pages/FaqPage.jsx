import React, { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

const FAQS = [
  {
    q: 'How much does shipping cost and how fast is delivery?',
    a: 'Orders above ₹2,000 qualify for free standard shipping across India. Orders below ₹2,000 carry a flat ₹99 fee. Most orders dispatch within 24 hours and arrive in 3–5 business days.',
  },
  {
    q: 'Are payments real on this demo storefront?',
    a: 'No. Because this is a portfolio showcase without a live payment gateway configured, Cash on Delivery is stored as PENDING and simulated Card/UPI options are explicitly labelled DEMO_PAID. No real money is ever charged.',
  },
  {
    q: 'Can I cancel my order after placing it?',
    a: 'Yes! Orders in PENDING or CONFIRMED status can be cancelled directly from your Order Details page. Cancelling immediately restores product inventory.',
  },
  {
    q: 'How do coupon codes work?',
    a: 'Enter a valid code like WELCOME10 or SAVE300 inside your Shopping Bag or Checkout page. Discounts are always validated and recalculated securely on our backend server.',
  },
  {
    q: 'What is your return policy?',
    a: 'We accept unworn, unused returns in original packaging within 30 days of delivery. Reach out via the Contact page with your order number to start a return.',
  },
  {
    q: 'Do I need an account to browse or save a wishlist?',
    a: 'No. You can browse products, filter, search, and maintain a browser-persisted cart and wishlist without signing in. An account is required to place orders, manage addresses, and leave reviews.',
  },
];

export default function FaqPage() {
  const [query, setQuery] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  const filtered = FAQS.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="text-center mb-10">
        <p className="eyebrow mb-2">Help center</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium mb-3">
          Frequently asked questions
        </h1>
        <p className="text-sm text-muted">
          Quick answers on shipping, coupons, demo payments, and order tracking.
        </p>
      </div>

      <div className="relative mb-8">
        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions..."
          className="input-field pl-10"
        />
      </div>

      <div className="divide-y divide-line border-y border-line bg-white">
        {filtered.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-medium hover:bg-cream/50 transition-colors"
              >
                <span className="text-sm sm:text-base">{item.q}</span>
                <ChevronDown
                  size={18}
                  className={`shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 text-sm text-muted leading-relaxed">{item.a}</div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="p-8 text-center text-sm text-muted">No matching questions found.</p>
        )}
      </div>

      <div className="mt-10 text-center text-sm text-muted">
        Still have questions?{' '}
        <Link to="/contact" className="text-ink font-semibold underline underline-offset-4">
          Contact our team
        </Link>
      </div>
    </div>
  );
}
