import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Box,
  FolderKanban,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { formatDate, formatMoney } from '../lib/format';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { TableSkeleton } from '../components/LoadingSkeleton';
import ConfirmDialog from '../components/ConfirmDialog';
import SalesChart from '../components/SalesChart';

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

const EMPTY_PRODUCT = {
  name: '',
  brand: '',
  category: '',
  price: '',
  originalPrice: '',
  stock: '',
  sku: '',
  image: '',
  description: '',
  featured: false,
  isActive: true,
};

const EMPTY_CATEGORY = { name: '', description: '', image: '', displayOrder: 0 };
const EMPTY_COUPON = {
  code: '',
  description: '',
  type: 'PERCENT',
  value: 10,
  minOrderAmount: 0,
  maxDiscount: '',
  usageLimit: '',
  expiresAt: '',
  isActive: true,
};

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [metrics, setMetrics] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [messages, setMessages] = useState([]);

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);

  // Forms for category & coupon
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);
  const [couponForm, setCouponForm] = useState(EMPTY_COUPON);

  // Delete confirmation
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [m, a, p, o, cu, cat, cp, rv, msg] = await Promise.all([
        api.get('/api/admin/metrics'),
        api.get('/api/admin/analytics'),
        api.get('/api/products?limit=48&includeInactive=true'),
        api.get('/api/admin/orders'),
        api.get('/api/admin/customers'),
        api.get('/api/categories?all=true'),
        api.get('/api/coupons'),
        api.get('/api/admin/reviews'),
        api.get('/api/contact'),
      ]);
      setMetrics(m.data.data);
      setAnalytics(a.data.data);
      setProducts(p.data.data.products || []);
      setOrders(o.data.data.orders || []);
      setCustomers(cu.data.data.customers || []);
      setCategories(cat.data.data.categories || []);
      setCoupons(cp.data.data.coupons || []);
      setReviews(rv.data.data.reviews || []);
      setMessages(msg.data.data.messages || []);
    } catch (err) {
      toast(getApiErrorMessage(err, 'Failed to load admin dashboard data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Product Handlers
  const openCreateProduct = () => {
    setEditingProductId(null);
    setProductForm({
      ...EMPTY_PRODUCT,
      category: categories[0]?.name || 'Audio',
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (prod) => {
    setEditingProductId(prod._id || prod.id);
    setProductForm({
      name: prod.name || '',
      brand: prod.brand || '',
      category: prod.category || '',
      price: prod.price ?? '',
      originalPrice: prod.originalPrice ?? '',
      stock: prod.stock ?? '',
      sku: prod.sku || '',
      image: prod.image || '',
      description: prod.description || '',
      featured: Boolean(prod.featured),
      isActive: prod.isActive !== false,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        originalPrice: productForm.originalPrice ? Number(productForm.originalPrice) : null,
        stock: Number(productForm.stock),
      };
      if (editingProductId) {
        await api.patch(`/api/products/${editingProductId}`, payload);
        toast('Product updated.');
      } else {
        await api.post('/api/products', payload);
        toast('Product added to catalog.');
      }
      setProductModalOpen(false);
      loadAll();
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not save product.'), 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickStock = async (productId, nextStock) => {
    if (nextStock < 0) return;
    try {
      await api.patch(`/api/products/${productId}`, { stock: nextStock });
      setProducts((prev) =>
        prev.map((p) => ((p._id || p.id) === productId ? { ...p, stock: nextStock } : p))
      );
      toast('Stock updated.');
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not update stock.'), 'error');
    }
  };

  // Order Status Handler
  const handleOrderStatus = async (orderId, status) => {
    try {
      const res = await api.patch(`/api/orders/${orderId}/status`, { status });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, ...res.data.data.order } : o)));
      toast(`Order updated to ${status}.`);
      api.get('/api/admin/metrics').then((r) => setMetrics(r.data.data)).catch(() => {});
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not update order status.'), 'error');
    }
  };

  // Category Handler
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/categories', categoryForm);
      setCategoryForm(EMPTY_CATEGORY);
      toast('Category created.');
      loadAll();
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not create category.'), 'error');
    }
  };

  // Coupon Handler
  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/coupons', {
        ...couponForm,
        value: Number(couponForm.value),
        minOrderAmount: Number(couponForm.minOrderAmount || 0),
        maxDiscount: couponForm.maxDiscount ? Number(couponForm.maxDiscount) : null,
        usageLimit: couponForm.usageLimit ? Number(couponForm.usageLimit) : null,
        expiresAt: couponForm.expiresAt || null,
      });
      setCouponForm(EMPTY_COUPON);
      toast('Coupon created.');
      loadAll();
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not create coupon.'), 'error');
    }
  };

  const handleToggleCoupon = async (coupon) => {
    try {
      await api.patch(`/api/coupons/${coupon._id}`, { isActive: !coupon.isActive });
      setCoupons((prev) =>
        prev.map((c) => (c._id === coupon._id ? { ...c, isActive: !c.isActive } : c))
      );
      toast(`Coupon ${!coupon.isActive ? 'activated' : 'paused'}.`);
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not update coupon.'), 'error');
    }
  };

  const handleMessageStatus = async (id, status) => {
    try {
      await api.patch(`/api/contact/${id}`, { status });
      setMessages((prev) => prev.map((m) => (m._id === id ? { ...m, status } : m)));
      toast(`Message marked ${status}.`);
    } catch (err) {
      toast(getApiErrorMessage(err, 'Could not update message.'), 'error');
    }
  };

  const executeDelete = async () => {
    if (!confirmTarget) return;
    try {
      if (confirmTarget.type === 'product') {
        await api.delete(`/api/products/${confirmTarget.id}`);
        toast('Product deleted.', 'info');
      } else if (confirmTarget.type === 'category') {
        await api.delete(`/api/categories/${confirmTarget.id}`);
        toast('Category deleted.', 'info');
      } else if (confirmTarget.type === 'coupon') {
        await api.delete(`/api/coupons/${confirmTarget.id}`);
        toast('Coupon deleted.', 'info');
      } else if (confirmTarget.type === 'review') {
        await api.delete(`/api/admin/reviews/${confirmTarget.id}`);
        toast('Review removed.', 'info');
      }
      loadAll();
    } catch (err) {
      toast(getApiErrorMessage(err, 'Delete failed.'), 'error');
    } finally {
      setConfirmTarget(null);
    }
  };

  const TABS = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'products', label: `Products (${products.length})`, icon: Box },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'reviews', label: `Reviews (${reviews.length})`, icon: MessageSquare },
    { id: 'messages', label: `Inbox (${messages.filter((m) => m.status === 'NEW').length})`, icon: Mail },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow mb-1.5">Admin control center</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium">Business pulse</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={loadAll} className="btn-outline py-2 px-4 text-xs">
            Refresh data
          </button>
          <button type="button" onClick={openCreateProduct} className="btn-primary py-2 px-4 text-xs">
            <Plus size={15} /> Add product
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 border-b border-line mb-8 overflow-x-auto">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              tab === id
                ? 'border-ink text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-6">
          <TableSkeleton rows={6} cols={5} />
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {tab === 'overview' && metrics && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Order volume (gross)', value: formatMoney(metrics.orderVolume), note: `${formatMoney(metrics.revenue)} verified paid` },
                  { label: 'Total orders', value: metrics.orders, note: `${metrics.pendingOrders} active / pending` },
                  { label: 'Customers', value: metrics.users, note: `Avg order ${formatMoney(metrics.averageOrderValue)}` },
                  { label: 'Low-stock alerts', value: metrics.lowStock, note: `of ${metrics.products} total products` },
                ].map((kpi) => (
                  <div key={kpi.label} className="card p-5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{kpi.label}</p>
                    <p className="text-2xl sm:text-3xl font-bold mt-2">{kpi.value}</p>
                    <p className="text-xs text-muted mt-1">{kpi.note}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-8 card p-6">
                  <div className="mb-4">
                    <p className="eyebrow">30-day trend</p>
                    <h2 className="font-serif text-2xl font-medium">Daily order volume</h2>
                  </div>
                  <SalesChart data={analytics?.dailySales || []} />
                </section>

                <section className="lg:col-span-4 card p-6 space-y-4">
                  <div>
                    <p className="eyebrow">Inventory watch</p>
                    <h2 className="font-serif text-2xl font-medium">Low-stock items</h2>
                  </div>
                  {(analytics?.lowStockProducts || []).length === 0 ? (
                    <p className="text-sm text-muted">All active products have healthy stock levels.</p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {analytics.lowStockProducts.map((p) => (
                        <li key={p._id} className="py-2.5 flex items-center gap-3 text-sm">
                          <img src={p.image} alt="" className="w-10 h-10 object-cover bg-cream-dark shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{p.name}</p>
                            <p className="text-xs font-mono text-muted">{p.sku}</p>
                          </div>
                          <span className="font-mono text-xs px-2 py-0.5 bg-amber-100 text-amber-900">
                            {p.stock} left
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="card p-6">
                  <h2 className="font-serif text-xl font-medium mb-4">Top selling products</h2>
                  {(analytics?.topProducts || []).length === 0 ? (
                    <p className="text-sm text-muted">No completed sales yet.</p>
                  ) : (
                    <div className="space-y-3 text-sm">
                      {analytics.topProducts.map((item) => (
                        <div key={item._id} className="flex items-center justify-between border-b border-line pb-2">
                          <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="text-xs text-muted">{item.unitsSold} units sold</p>
                          </div>
                          <span className="font-bold">{formatMoney(item.revenue)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="card p-6">
                  <h2 className="font-serif text-xl font-medium mb-4">Orders by status</h2>
                  {(analytics?.ordersByStatus || []).length === 0 ? (
                    <p className="text-sm text-muted">No orders yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {analytics.ordersByStatus.map((s) => (
                        <div key={s._id} className="border border-line px-4 py-2.5 bg-cream/50 text-sm">
                          <OrderStatusBadge status={s._id} />
                          <span className="ml-2 font-bold">{s.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {tab === 'products' && (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[760px]">
                <thead className="bg-cream border-b border-line font-mono text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Inventory</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {products.map((prod) => {
                    const id = prod._id || prod.id;
                    return (
                      <tr key={id} className="hover:bg-cream/30">
                        <td className="p-4 flex items-center gap-3">
                          <img src={prod.image} alt="" className="w-11 h-11 object-cover bg-cream-dark shrink-0" />
                          <div>
                            <p className="font-semibold">{prod.name}</p>
                            <p className="text-xs font-mono text-muted">{prod.sku} · {prod.brand}</p>
                          </div>
                        </td>
                        <td className="p-4">{prod.category}</td>
                        <td className="p-4 font-semibold">{formatMoney(prod.price)}</td>
                        <td className="p-4">
                          <div className="inline-flex items-center border border-line bg-white">
                            <button
                              type="button"
                              aria-label="Decrease stock"
                              onClick={() => handleQuickStock(id, prod.stock - 1)}
                              className="px-2 py-1 hover:bg-cream"
                            >
                              −
                            </button>
                            <span
                              className={`px-2.5 text-xs font-mono font-semibold ${
                                prod.stock < 10 ? 'text-amber-700' : 'text-ink'
                              }`}
                            >
                              {prod.stock}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase stock"
                              onClick={() => handleQuickStock(id, prod.stock + 1)}
                              className="px-2 py-1 hover:bg-cream"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={`text-[11px] font-mono uppercase px-2 py-0.5 border ${
                              prod.isActive !== false
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-stone-100 text-stone-600 border-stone-200'
                            }`}
                          >
                            {prod.isActive !== false ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditProduct(prod)}
                            aria-label={`Edit ${prod.name}`}
                            className="p-2 text-muted hover:text-ink"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmTarget({ type: 'product', id, label: prod.name })}
                            aria-label={`Delete ${prod.name}`}
                            className="p-2 text-muted hover:text-rose-700"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ORDERS */}
          {tab === 'orders' && (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[820px]">
                <thead className="bg-cream border-b border-line font-mono text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="p-4">Order #</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {orders.map((order) => {
                    const locked = ['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(order.status);
                    return (
                      <tr key={order._id} className="hover:bg-cream/30">
                        <td className="p-4 font-mono text-xs font-semibold">{order.orderNumber}</td>
                        <td className="p-4">
                          <p className="font-medium">{order.user?.name || order.shippingAddress?.name}</p>
                          <p className="text-xs text-muted">{order.user?.email}</p>
                        </td>
                        <td className="p-4 text-xs text-muted">{formatDate(order.createdAt)}</td>
                        <td className="p-4 font-bold">{formatMoney(order.totals?.total)}</td>
                        <td className="p-4">
                          <PaymentStatusBadge status={order.paymentStatus} />
                        </td>
                        <td className="p-4">
                          {locked ? (
                            <OrderStatusBadge status={order.status} />
                          ) : (
                            <select
                              value={order.status}
                              onChange={(e) => handleOrderStatus(order._id, e.target.value)}
                              className="border border-line bg-white px-2.5 py-1.5 text-xs font-mono focus:border-ink focus:outline-none"
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-muted">
                        No orders yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* CUSTOMERS */}
          {tab === 'customers' && (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[680px]">
                <thead className="bg-cream border-b border-line font-mono text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Orders</th>
                    <th className="p-4">Total spent</th>
                    <th className="p-4">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {customers.map((c) => (
                    <tr key={c._id} className="hover:bg-cream/30">
                      <td className="p-4">
                        <p className="font-semibold">{c.name}</p>
                        <p className="text-xs text-muted">{c.email}</p>
                      </td>
                      <td className="p-4 font-mono text-xs">{c.role}</td>
                      <td className="p-4">{c.orderCount}</td>
                      <td className="p-4 font-semibold">{formatMoney(c.totalSpent)}</td>
                      <td className="p-4 text-xs text-muted">{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* CATEGORIES */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleCreateCategory} className="lg:col-span-4 card p-6 space-y-4 h-fit">
                <h2 className="font-serif text-xl font-medium">Add category</h2>
                <input
                  required
                  placeholder="Category name"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Description"
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  className="input-field"
                />
                <input
                  placeholder="Image URL (optional)"
                  value={categoryForm.image}
                  onChange={(e) => setCategoryForm({ ...categoryForm, image: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full">
                  <Plus size={15} /> Create category
                </button>
              </form>

              <div className="lg:col-span-8 card divide-y divide-line">
                {categories.map((cat) => (
                  <div key={cat._id || cat.slug} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">{cat.name}</p>
                      <p className="text-xs text-muted">
                        /{cat.slug} · {cat.productCount || 0} products
                      </p>
                    </div>
                    {cat._id && (
                      <button
                        type="button"
                        onClick={() => setConfirmTarget({ type: 'category', id: cat._id, label: cat.name })}
                        className="p-2 text-muted hover:text-rose-700"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COUPONS */}
          {tab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleCreateCoupon} className="lg:col-span-4 card p-6 space-y-3 h-fit">
                <h2 className="font-serif text-xl font-medium">Create coupon</h2>
                <input
                  required
                  placeholder="Code (e.g. FESTIVE20)"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  className="input-field font-mono uppercase"
                />
                <input
                  placeholder="Description"
                  value={couponForm.description}
                  onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                  className="input-field"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={couponForm.type}
                    onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })}
                    className="input-field"
                  >
                    <option value="PERCENT">Percent (%)</option>
                    <option value="FIXED">Fixed (₹)</option>
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    placeholder="Value"
                    value={couponForm.value}
                    onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min order ₹"
                    value={couponForm.minOrderAmount}
                    onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                    className="input-field"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Max disc ₹"
                    value={couponForm.maxDiscount}
                    onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: e.target.value })}
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  <Plus size={15} /> Add coupon
                </button>
              </form>

              <div className="lg:col-span-8 card divide-y divide-line">
                {coupons.map((cp) => (
                  <div key={cp._id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono font-semibold text-sm">{cp.code}</p>
                      <p className="text-xs text-muted">
                        {cp.type === 'PERCENT' ? `${cp.value}% off` : `₹${cp.value} off`} · Min ₹{cp.minOrderAmount || 0} · Used {cp.usedCount || 0}x
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleCoupon(cp)}
                        className={`text-xs font-mono px-2.5 py-1 border ${
                          cp.isActive
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-stone-100 text-stone-600 border-stone-200'
                        }`}
                      >
                        {cp.isActive ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmTarget({ type: 'coupon', id: cp._id, label: cp.code })}
                        className="p-2 text-muted hover:text-rose-700"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REVIEWS */}
          {tab === 'reviews' && (
            <div className="card divide-y divide-line">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-muted">
                      {rev.product?.name || 'Product'} · {rev.rating}/5 ★ · {rev.userName}
                    </p>
                    <p className="font-semibold text-sm">{rev.title}</p>
                    <p className="text-sm text-muted">{rev.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmTarget({ type: 'review', id: rev._id, label: rev.title })}
                    className="p-2 text-muted hover:text-rose-700 shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              {reviews.length === 0 && (
                <p className="p-8 text-center text-sm text-muted">No customer reviews yet.</p>
              )}
            </div>
          )}

          {/* CONTACT MESSAGES */}
          {tab === 'messages' && (
            <div className="card divide-y divide-line">
              {messages.map((msg) => (
                <div key={msg._id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{msg.subject}</p>
                      <p className="text-xs text-muted">
                        {msg.name} ({msg.email}) · {formatDate(msg.createdAt)}
                      </p>
                    </div>
                    <select
                      value={msg.status}
                      onChange={(e) => handleMessageStatus(msg._id, e.target.value)}
                      className="border border-line bg-white px-2.5 py-1 text-xs font-mono"
                    >
                      <option value="NEW">NEW</option>
                      <option value="READ">READ</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
                  </div>
                  <p className="text-sm text-muted leading-relaxed">{msg.message}</p>
                </div>
              ))}
              {messages.length === 0 && (
                <p className="p-8 text-center text-sm text-muted">Inbox is empty.</p>
              )}
            </div>
          )}
        </>
      )}

      {/* Product Create/Edit Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-line shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl font-medium">
                {editingProductId ? 'Edit product' : 'Add new product'}
              </h2>
              <button type="button" onClick={() => setProductModalOpen(false)} className="text-muted hover:text-ink">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-muted">Name *</span>
                  <input required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} className="input-field" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">Brand *</span>
                  <input required value={productForm.brand} onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })} className="input-field" />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-muted">Category *</span>
                  <input required value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} className="input-field" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">SKU *</span>
                  <input required value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })} className="input-field font-mono" />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-muted">Price ₹ *</span>
                  <input required type="number" min="1" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} className="input-field" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">MRP ₹</span>
                  <input type="number" min="1" value={productForm.originalPrice} onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })} className="input-field" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted">Stock *</span>
                  <input required type="number" min="0" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} className="input-field" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs text-muted">Image URL *</span>
                <input required value={productForm.image} onChange={(e) => setProductForm({ ...productForm, image: e.target.value })} className="input-field" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-muted">Description *</span>
                <textarea required minLength={10} rows={3} value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} className="input-field resize-none" />
              </label>
              <div className="flex gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={productForm.featured} onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })} className="accent-ink" />
                  Featured on homepage
                </label>
                <label className="inline-flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={productForm.isActive} onChange={(e) => setProductForm({ ...productForm, isActive: e.target.checked })} className="accent-ink" />
                  Visible in catalog
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button type="button" onClick={() => setProductModalOpen(false)} className="btn-outline py-2 px-4">
                  Cancel
                </button>
                <button type="submit" disabled={savingProduct} className="btn-primary py-2 px-5">
                  {savingProduct ? 'Saving...' : editingProductId ? 'Update product' : 'Create product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={`Delete ${confirmTarget?.type}?`}
        message={`Are you sure you want to permanently remove "${confirmTarget?.label}"? This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={executeDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
