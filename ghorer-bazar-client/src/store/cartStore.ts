'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  image: string;
  price: number;
  regularPrice?: number;
  quantity: number;
  variation?: string;
  maxStock?: number;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  sessionKey: string;
  addItem: (item: CartItem, openDrawer?: boolean) => void;
  removeItem: (slug: string, variation?: string) => void;
  updateQuantity: (slug: string, quantity: number, variation?: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}

const sameItem = (a: CartItem, slug: string, variation?: string) =>
  a.slug === slug && (a.variation || '') === (variation || '');

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      sessionKey: `gb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

      addItem: (item, openDrawer = true) => {
        const items = get().items;
        const idx = items.findIndex((i) => sameItem(i, item.slug, item.variation));
        const max = typeof item.maxStock === 'number' && item.maxStock > 0 ? item.maxStock : 999;

        if (idx > -1) {
          const updated = [...items];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(updated[idx].quantity + item.quantity, max),
          };
          set({ items: updated, ...(openDrawer ? { isOpen: true } : {}) });
        } else {
          set({
            items: [...items, { ...item, quantity: Math.min(item.quantity, max) }],
            ...(openDrawer ? { isOpen: true } : {}),
          });
        }
      },

      removeItem: (slug, variation) => {
        set({ items: get().items.filter((i) => !sameItem(i, slug, variation)) });
      },

      updateQuantity: (slug, quantity, variation) => {
        if (quantity <= 0) {
          get().removeItem(slug, variation);
          return;
        }
        set({
          items: get().items.map((i) =>
            sameItem(i, slug, variation)
              ? { ...i, quantity: Math.min(quantity, i.maxStock || 999) }
              : i,
          ),
        });
      },

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set({ isOpen: !get().isOpen }),
    }),
    {
      name: 'ghorer-bazar-cart-v1',
      partialize: (state) => ({ items: state.items, sessionKey: state.sessionKey }),
    },
  ),
);

export const getCartSubtotal = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.price * i.quantity, 0);

export const getCartCount = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.quantity, 0);
