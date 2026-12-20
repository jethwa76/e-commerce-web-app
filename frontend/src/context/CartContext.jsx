import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, TAX_RATE, productIdOf } from '../lib/format';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function CartProvider({ children }) {
  const { toast } = useToast();
  const [cart, setCart] = useState(() => readStorage('ss_cart', []));
  const [wishlist, setWishlist] = useState(() => readStorage('ss_wish', []));
  const [coupon, setCoupon] = useState(() => readStorage('ss_coupon', null));

  useEffect(() => {
    localStorage.setItem('ss_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('ss_wish', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (coupon) localStorage.setItem('ss_coupon', JSON.stringify(coupon));
    else localStorage.removeItem('ss_coupon');
  }, [coupon]);

  const addToCart = useCallback(
    (product, qty = 1) => {
      const id = productIdOf(product);
      if (!id) return;
      if (product.stock <= 0) {
        toast('This product is currently out of stock.', 'error');
        return;
      }

      const existing = cart.find((item) => productIdOf(item) === id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + qty, product.stock);
        if (nextQty === existing.quantity) {
          toast(`Maximum available stock (${product.stock}) reached.`, 'info');
          return;
        }
        toast(`Updated "${product.name}" quantity to ${nextQty}.`);
        setCart((prev) =>
          prev.map((item) =>
            productIdOf(item) === id ? { ...item, ...product, quantity: nextQty } : item
          )
        );
      } else {
        toast(`Added "${product.name}" to your bag.`);
        setCart((prev) => [...prev, { ...product, quantity: Math.min(qty, product.stock) }]);
      }
    },
    [cart, toast]
  );

  const updateQuantity = useCallback((id, nextQty) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (productIdOf(item) !== id) return item;
          const capped = Math.max(0, Math.min(nextQty, item.stock ?? 99));
          return { ...item, quantity: capped };
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback(
    (id) => {
      setCart((prev) => prev.filter((item) => productIdOf(item) !== id));
      toast('Item removed from bag.', 'info');
    },
    [toast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setCoupon(null);
  }, []);

  const toggleWishlist = useCallback(
    (product) => {
      const id = productIdOf(product);
      const exists = wishlist.some((item) => productIdOf(item) === id);
      if (exists) {
        toast('Removed from wishlist.', 'info');
        setWishlist((prev) => prev.filter((item) => productIdOf(item) !== id));
      } else {
        toast(`Saved "${product.name}" to wishlist.`);
        setWishlist((prev) => [...prev, product]);
      }
    },
    [wishlist, toast]
  );

  const isWishlisted = useCallback(
    (productOrId) => {
      const id = typeof productOrId === 'string' ? productOrId : productIdOf(productOrId);
      return wishlist.some((item) => productIdOf(item) === id);
    },
    [wishlist]
  );

  const summary = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const discount = coupon ? Math.min(coupon.discount || 0, subtotal) : 0;
    const discountedSubtotal = Math.max(0, subtotal - discount);
    const shipping =
      subtotal === 0 ? 0 : discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
    const tax = Math.round(discountedSubtotal * TAX_RATE);
    const total = discountedSubtotal + shipping + tax;
    const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal);

    return {
      subtotal,
      itemCount,
      discount,
      shipping,
      tax,
      total,
      remainingForFreeShipping,
    };
  }, [cart, coupon]);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        coupon,
        setCoupon,
        summary,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
