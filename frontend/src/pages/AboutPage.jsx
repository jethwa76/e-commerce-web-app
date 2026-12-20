import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, HeartHandshake, Leaf } from 'lucide-react';

export default function AboutPage() {
  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="eyebrow">Our story</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-tight">
              Fewer things, chosen with more care.
            </h1>
            <p className="text-muted leading-relaxed">
              ShopSphere began with a simple idea: everyday objects shape how calm, focused, and comfortable our days feel. Instead of overwhelming aisles of disposable trends, we curate a focused edit of durable audio, workspace, home, and travel essentials.
            </p>
            <p className="text-muted leading-relaxed">
              Every product is paired with transparent pricing, real customer reviews, and straightforward order tracking — backed by a modern full-stack engineering foundation designed for reliability and security.
            </p>
            <Link to="/products" className="btn-primary mt-2">
              Explore the collection <ArrowRight size={16} />
            </Link>
          </div>
          <div className="lg:col-span-6">
            <img
              src="https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1200&q=80"
              alt="Sunlit minimal interior space with curated homeware"
              className="w-full aspect-[4/3] object-cover border border-line"
            />
          </div>
        </div>
      </section>

      <section className="bg-ink text-cream py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-10">
          {[
            {
              icon: Compass,
              title: 'Thoughtful curation',
              body: 'Every brand we stock is evaluated on repairability, tactile finish, and honest everyday value.',
            },
            {
              icon: Leaf,
              title: 'Built to endure',
              body: 'Recycled nylons, brushed aluminum, glazed stoneware, and European linen designed to outlast fast cycles.',
            },
            {
              icon: HeartHandshake,
              title: 'Transparent commerce',
              body: 'No hidden fees, server-verified pricing, instant coupon validation, and effortless early-order cancellations.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="space-y-3">
              <div className="w-10 h-10 bg-lime text-ink flex items-center justify-center">
                <Icon size={20} />
              </div>
              <h2 className="font-serif text-2xl">{title}</h2>
              <p className="text-sm text-cream/75 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
