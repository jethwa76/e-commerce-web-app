import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import CartPage from '../pages/CartPage';
import LoginPage from '../pages/LoginPage';
import CheckoutPage from '../pages/CheckoutPage';
import NotFoundPage from '../pages/NotFoundPage';
import api from '../lib/api';

vi.mock('../lib/api', () => {
  const mockApi = {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: { request: { use: vi.fn() } },
  };
  return {
    default: mockApi,
    getApiErrorMessage: (err, fallback = 'Error') => err?.response?.data?.message || fallback,
    getApiFieldErrors: (err) => err?.response?.data?.errors || {},
  };
});

function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>{ui}</CartProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

const sampleProduct = {
  _id: 'prod-1',
  id: 'prod-1',
  name: 'Aura Headphones',
  slug: 'aura-headphones',
  brand: 'Aurora',
  category: 'Audio',
  price: 2500,
  originalPrice: 3200,
  stock: 5,
  rating: 4.8,
  reviewCount: 42,
  image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
};

describe('ProductCard', () => {
  it('renders product details, discount badge, adds to cart, and toggles wishlist', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductCard product={sampleProduct} />);

    expect(screen.getByText('Aura Headphones')).toBeInTheDocument();
    expect(screen.getByText('22% off')).toBeInTheDocument();
    expect(screen.getByText('Only 5 left')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add to bag/i }));
    expect(JSON.parse(localStorage.getItem('ss_cart'))).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /add aura headphones to wishlist/i }));
    expect(JSON.parse(localStorage.getItem('ss_wish'))).toHaveLength(1);
  });

  it('disables add to bag when out of stock', () => {
    renderWithProviders(<ProductCard product={{ ...sampleProduct, stock: 0 }} />);
    expect(screen.getByRole('button', { name: /out of stock/i })).toBeDisabled();
  });
});

describe('CartPage', () => {
  beforeEach(() => {
    api.get.mockReset();
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
  });

  it('shows empty state when bag is empty', () => {
    renderWithProviders(<CartPage />);
    expect(screen.getByText(/your bag is empty/i)).toBeInTheDocument();
  });

  it('updates quantity, applies a coupon, and updates totals', async () => {
    const user = userEvent.setup();
    localStorage.setItem('ss_cart', JSON.stringify([{ ...sampleProduct, quantity: 1 }]));
    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: { code: 'WELCOME10', discount: 250, type: 'PERCENT', value: 10 },
      },
    });

    renderWithProviders(<CartPage />);
    expect(screen.getByText('Aura Headphones')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /increase quantity of aura headphones/i }));
    expect(JSON.parse(localStorage.getItem('ss_cart'))[0].quantity).toBe(2);

    await user.type(screen.getByPlaceholderText(/coupon code/i), 'WELCOME10');
    await user.click(screen.getByRole('button', { name: /^apply$/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/api/coupons/validate', {
        code: 'WELCOME10',
        subtotal: 5000,
      });
      expect(screen.getByText('Discount (WELCOME10)')).toBeInTheDocument();
      expect(screen.getByText('₹4,988')).toBeInTheDocument();
    });
  });
});

describe('LoginPage', () => {
  beforeEach(() => {
    api.get.mockReset();
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
  });

  it('submits credentials and handles invalid login errors', async () => {
    const user = userEvent.setup();
    api.post.mockRejectedValueOnce({
      response: { data: { message: 'Email or password is incorrect.' } },
    });

    renderWithProviders(<LoginPage />);
    await user.type(screen.getByLabelText(/email/i), 'wrong@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'badpass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    });
  });
});

describe('CheckoutPage', () => {
  beforeEach(() => {
    api.get.mockReset();
    api.post.mockReset();
    api.patch.mockReset();
    api.delete.mockReset();
  });

  it('validates and places a demo order clearing the cart', async () => {
    const user = userEvent.setup();
    localStorage.setItem('ss_cart', JSON.stringify([{ ...sampleProduct, quantity: 1 }]));
    localStorage.setItem(
      'ss_user',
      JSON.stringify({ id: 'u1', name: 'Aarav Mehta', email: 'aarav@example.com', role: 'USER', addresses: [] })
    );
    api.get.mockResolvedValue({
      data: { data: { user: { id: 'u1', name: 'Aarav Mehta', email: 'aarav@example.com', role: 'USER', addresses: [] } } },
    });
    api.post.mockResolvedValueOnce({
      data: {
        data: {
          order: { _id: 'ord-1', orderNumber: 'SS-TEST-1', status: 'PENDING', paymentStatus: 'PENDING' },
        },
      },
    });

    renderWithProviders(<CheckoutPage />);
    expect(screen.getByText(/portfolio demo mode/i)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/house number, street/i), '42 Indiranagar');
    await user.type(screen.getByLabelText(/city \*/i), 'Bengaluru');
    await user.type(screen.getByLabelText(/state \*/i), 'Karnataka');
    await user.type(screen.getByLabelText(/postal code \*/i), '560038');
    await user.click(screen.getByRole('button', { name: /place order/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/api/orders',
        expect.objectContaining({
          items: [{ productId: 'prod-1', quantity: 1 }],
          paymentMethod: 'COD',
        })
      );
      expect(JSON.parse(localStorage.getItem('ss_cart'))).toHaveLength(0);
    });
  });
});

describe('NotFoundPage', () => {
  it('renders 404 message and recovery links', () => {
    renderWithProviders(<NotFoundPage />);
    expect(screen.getByText(/page not found/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back home/i })).toBeInTheDocument();
  });
});
