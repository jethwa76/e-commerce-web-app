import React, { useState } from 'react';
import { Clock, Mail, MapPin, Send } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function ContactPage() {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/api/contact', form);
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      toast('Message sent! We will get back to you soon.');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not send message.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-xl mb-12">
        <p className="eyebrow mb-2">Get in touch</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium mb-3">Contact us</h1>
        <p className="text-muted text-sm sm:text-base">
          Questions about an order, product sizing, or studio bulk gifting? Send us a note and we’ll respond within one business day.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          {[
            {
              icon: Mail,
              title: 'Email',
              text: 'support@shopsphere.dev',
            },
            {
              icon: MapPin,
              title: 'Studio',
              text: '100 Feet Road, Indiranagar, Bengaluru, KA 560038',
            },
            {
              icon: Clock,
              title: 'Support hours',
              text: 'Monday – Saturday, 10:00 AM to 6:30 PM IST',
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5 flex items-start gap-4">
              <div className="w-10 h-10 bg-sage/60 flex items-center justify-center shrink-0">
                <Icon size={18} />
              </div>
              <div>
                <h2 className="font-semibold text-sm">{title}</h2>
                <p className="text-sm text-muted mt-0.5">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="card p-8 sm:p-10 text-center space-y-4">
              <h2 className="font-serif text-3xl font-medium">Message received</h2>
              <p className="text-sm text-muted">
                Thank you for writing to ShopSphere. Our support team reviews messages daily and will reply to your email shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="btn-outline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="text-xs font-medium text-muted">Your name *</span>
                  <input
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-medium text-muted">Email address *</span>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-field"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Subject *</span>
                <input
                  required
                  minLength={3}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Order help, product question, partnership..."
                  className="input-field"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Message *</span>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us how we can help..."
                  className="input-field resize-none"
                />
              </label>
              <button type="submit" disabled={loading} className="btn-primary">
                <Send size={15} /> {loading ? 'Sending...' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
