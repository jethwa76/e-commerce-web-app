import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
  LayoutDashboard,
  Package,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const NAV_LINKS = [
  { to: '/products', label: 'Shop' },
  { to: '/about', label: 'Our Story' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export default function Layout() {
  const { summary, wishlist } = useCart();
  const { user, isAdmin, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    toast('You have been signed out.', 'info');
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-ink">
      <div className="bg-ink text-cream text-[11px] font-mono tracking-wider uppercase text-center py-2 px-4">
        Free shipping on orders above ₹2,000 · Use code{' '}
        <span className="text-lime font-medium">WELCOME10</span> for 10% off your first order
      </div>

      <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 -ml-2 hover:bg-ink/5 rounded"
              aria-label="Toggle menu"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/" className="text-xl sm:text-2xl font-bold tracking-tight">
              Shop<span className="font-serif italic font-medium">Sphere</span>
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `py-1 transition-colors border-b-2 ${
                    isActive
                      ? 'border-ink text-ink'
                      : 'border-transparent text-muted hover:text-ink'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `py-1 inline-flex items-center gap-1.5 transition-colors border-b-2 ${
                    isActive
                      ? 'border-ink text-ink'
                      : 'border-transparent text-muted hover:text-ink'
                  }`
                }
              >
                <LayoutDashboard size={15} />
                Admin
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              className="p-2 hover:bg-ink/5 rounded-full transition-colors"
            >
              <Search size={19} />
            </button>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlist.length} items)`}
              className="relative p-2 hover:bg-ink/5 rounded-full transition-colors"
            >
              <Heart size={19} />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-sage text-ink text-[10px] font-mono font-medium rounded-full flex items-center justify-center border border-ink/10">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label={`Shopping bag (${summary.itemCount} items)`}
              className="relative p-2 hover:bg-ink/5 rounded-full transition-colors"
            >
              <ShoppingBag size={19} />
              {summary.itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-lime text-ink text-[10px] font-mono font-semibold rounded-full flex items-center justify-center">
                  {summary.itemCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="hidden sm:inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1.5 text-sm font-medium hover:bg-ink/5 rounded-full transition-colors"
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                >
                  <span className="w-7 h-7 rounded-full bg-ink text-lime flex items-center justify-center text-xs font-mono uppercase">
                    {user.name?.charAt(0) || 'U'}
                  </span>
                  <span className="max-w-[90px] truncate">{user.name?.split(' ')[0]}</span>
                  <ChevronDown size={14} className="text-muted" />
                </button>
                <Link
                  to="/profile"
                  aria-label="Profile"
                  className="sm:hidden p-2 hover:bg-ink/5 rounded-full transition-colors block"
                >
                  <UserRound size={19} />
                </Link>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-52 bg-white border border-line shadow-lg z-20 py-1.5">
                      <div className="px-4 py-2 border-b border-line">
                        <p className="text-sm font-semibold truncate">{user.name}</p>
                        <p className="text-xs text-muted truncate">{user.email}</p>
                      </div>
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-cream transition-colors"
                      >
                        <UserRound size={16} /> Profile & Addresses
                      </Link>
                      <Link
                        to="/orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-cream transition-colors"
                      >
                        <Package size={16} /> My Orders
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-cream transition-colors"
                        >
                          <LayoutDashboard size={16} /> Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-700 hover:bg-rose-50 transition-colors border-t border-line mt-1"
                      >
                        <LogOut size={16} /> Sign out
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-ink/20 hover:border-ink hover:bg-ink hover:text-white transition-colors"
              >
                <UserRound size={16} />
                <span className="hidden sm:inline">Sign in</span>
              </Link>
            )}
          </div>
        </div>

        {/* Expandable Quick Search Bar */}
        {searchOpen && (
          <div className="border-t border-line bg-white">
            <form
              onSubmit={handleSearch}
              className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3"
            >
              <Search size={18} className="text-muted shrink-0" />
              <input
                autoFocus
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headphones, lamps, keyboards, travel gear..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button type="submit" className="btn-primary py-2 px-4 text-xs">
                Search
              </button>
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="p-1.5 text-muted hover:text-ink"
              >
                <X size={18} />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-line bg-white px-4 py-4 space-y-3">
            <form onSubmit={handleSearch} className="flex items-center gap-2 border border-line px-3 py-2 bg-cream/50">
              <Search size={16} className="text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="flex-1 text-sm bg-transparent focus:outline-none"
              />
            </form>
            <nav className="flex flex-col divide-y divide-line/60">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 text-sm font-medium text-ink"
                >
                  {link.label}
                </NavLink>
              ))}
              {user && (
                <>
                  <NavLink to="/orders" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm font-medium">
                    My Orders
                  </NavLink>
                  <NavLink to="/profile" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm font-medium">
                    Profile & Addresses
                  </NavLink>
                </>
              )}
              {isAdmin && (
                <NavLink to="/admin" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm font-medium text-ink">
                  Admin Dashboard
                </NavLink>
              )}
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-2.5 text-left text-sm font-medium text-rose-700"
                >
                  Sign out
                </button>
              ) : (
                <NavLink to="/register" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm font-medium">
                  Create Account
                </NavLink>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-ink text-cream mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="text-2xl font-bold tracking-tight inline-block">
              Shop<span className="font-serif italic font-medium text-lime">Sphere</span>
            </Link>
            <p className="text-sm text-cream/70 max-w-sm leading-relaxed">
              Considered lifestyle essentials selected for calm design, lasting materials, and everyday joy. Built as a production-grade full-stack commerce platform.
            </p>
            <p className="text-xs font-mono text-cream/50">
              DEMO STOREFRONT · Simulated payments clearly marked
            </p>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-cream/50 mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-cream/80">
              <li><Link to="/products" className="hover:text-lime transition-colors">All Products</Link></li>
              <li><Link to="/wishlist" className="hover:text-lime transition-colors">Saved Wishlist</Link></li>
              <li><Link to="/cart" className="hover:text-lime transition-colors">Shopping Bag</Link></li>
              <li><Link to="/orders" className="hover:text-lime transition-colors">Track Orders</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-cream/50 mb-4">
              Support
            </h3>
            <ul className="space-y-2.5 text-sm text-cream/80">
              <li><Link to="/about" className="hover:text-lime transition-colors">Our Story</Link></li>
              <li><Link to="/faq" className="hover:text-lime transition-colors">FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-lime transition-colors">Contact Us</Link></li>
              <li><Link to="/profile" className="hover:text-lime transition-colors">My Account</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-cream/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-cream/50">
            <span>© {new Date().getFullYear()} ShopSphere. All rights reserved.</span>
            <span className="font-mono">React · Vite · Tailwind · Express · MongoDB</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
