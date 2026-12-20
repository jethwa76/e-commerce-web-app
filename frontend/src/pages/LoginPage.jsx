import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../lib/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login({ email, password });
      toast(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(user.role === 'ADMIN' && redirectTo === '/' ? '/admin' : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-white border border-line p-8 sm:p-10 shadow-sm">
        <p className="eyebrow mb-2">Welcome back</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium mb-6">Sign in</h1>

        {error && (
          <div role="alert" className="mb-5 bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2.5 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Password</span>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pr-10"
              />
              <button
                type="button"
                aria-label={showPw ? 'Hide password' : 'Show password'}
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? 'Signing in...' : 'Sign in'} <ArrowRight size={16} />
          </button>
        </form>

        <p className="text-sm text-muted text-center mt-6">
          New to ShopSphere?{' '}
          <Link to="/register" className="text-ink font-semibold underline underline-offset-4">
            Create an account
          </Link>
        </p>

        <div className="mt-6 pt-5 border-t border-line text-xs text-muted space-y-1">
          <p className="font-mono uppercase tracking-wider text-[10px]">Seeded development accounts</p>
          <p>Shopper: <span className="font-mono text-ink">user@shopsphere.dev</span> / <span className="font-mono text-ink">User@12345</span></p>
          <p>Admin: <span className="font-mono text-ink">admin@shopsphere.dev</span> / <span className="font-mono text-ink">Admin@12345</span></p>
        </div>
      </div>
    </div>
  );
}
