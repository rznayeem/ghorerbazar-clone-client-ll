'use client';

import React from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore, getCartSubtotal, getCartCount } from '@/store/cartStore';
import { formatBDT } from '@/lib/bdDistricts';
import type { Product } from '@/types';

interface CartDrawerProps {
  upsells?: Product[];
  freeDeliveryThreshold?: number;
}

export default function CartDrawer({
  upsells = [],
  freeDeliveryThreshold = 2500,
}: CartDrawerProps) {
  const { items, isOpen, closeCart, updateQuantity, removeItem, addItem } = useCartStore();
  const subtotal = getCartSubtotal(items);
  const count = getCartCount(items);
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));

  if (!isOpen) return null;

  const filteredUpsells = upsells
    .filter((p) => !items.some((i) => i.slug === p.slug))
    .slice(0, 6);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity"
        onClick={closeCart}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 bg-[#041f1e] text-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#f48721]" />
            <h2 className="font-bold text-base">Shopping Cart ({count})</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="flex items-center gap-1 text-xs font-medium text-slate-200 hover:text-white px-2 py-1 rounded hover:bg-white/10"
          >
            <span>Close</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free delivery progress */}
        <div className="px-4 py-2.5 bg-orange-50/80 border-b border-orange-100">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700 mb-1.5">
            <Truck className="w-4 h-4 text-[#f48721] shrink-0" />
            {remainingForFree > 0 ? (
              <span>
                Add <strong className="text-[#f48721]">{formatBDT(remainingForFree)}</strong> more for{' '}
                <strong>FREE nationwide delivery!</strong>
              </span>
            ) : (
              <span className="text-emerald-700 font-semibold">
                Congratulations! You unlocked FREE delivery across Bangladesh!
              </span>
            )}
          </div>
          <div className="w-full h-1.5 bg-orange-200/70 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#f48721] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart Items + Upsells */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700 mb-1">Your shopping cart is empty</p>
              <p className="text-xs text-slate-500 mb-4">
                Add pure honey, ghee, dates, gurr, or organic spices to get started.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="px-4 py-2 rounded bg-[#f48721] text-white text-xs font-semibold hover:bg-[#dd7312]"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={`${item.slug}-${item.variation || ''}`} className="py-3 flex gap-3">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="w-16 h-16 rounded border border-slate-200 overflow-hidden shrink-0 bg-slate-50"
                  >
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeCart}
                        className="text-xs sm:text-sm font-semibold text-[#222831] hover:text-[#f48721] line-clamp-2"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.slug, item.variation)}
                        className="text-slate-400 hover:text-red-500 p-0.5"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.variation && (
                      <span className="inline-block text-[11px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded mt-0.5">
                        {item.variation}
                      </span>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-slate-200 rounded">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.slug, item.quantity - 1, item.variation)}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.slug, item.quantity + 1, item.variation)}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#222831]">
                        {formatBDT(item.price * item.quantity, true)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Cart Upsell Strip — matching ghorerbazar.com cart drawer */}
          {filteredUpsells.length > 0 && (
            <div className="pt-3 border-t border-slate-200">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2.5">
                You May Also Like
              </p>
              <div className="space-y-2">
                {filteredUpsells.map((up) => (
                  <div
                    key={up.slug}
                    className="flex items-center gap-2.5 p-2 rounded border border-slate-100 hover:border-orange-200 bg-slate-50/60"
                  >
                    <img
                      src={up.image}
                      alt={up.title}
                      className="w-11 h-11 rounded object-cover shrink-0 border border-slate-200"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/products/${up.slug}`}
                        onClick={closeCart}
                        className="text-xs font-semibold text-[#222831] hover:text-[#f48721] line-clamp-1"
                      >
                        {up.title}
                      </Link>
                      <span className="text-xs font-bold text-[#f48721]">{formatBDT(up.price)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        addItem(
                          {
                            productId: up._id,
                            slug: up.slug,
                            title: up.title,
                            image: up.image,
                            price: up.price,
                            regularPrice: up.regularPrice,
                            quantity: 1,
                            maxStock: up.stock,
                          },
                          true,
                        );
                        toast.success(`Added ${up.title}`);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold rounded bg-[#041f1e] hover:bg-[#f48721] text-white transition-colors shrink-0"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 p-4 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-600">Subtotal:</span>
            <span className="text-lg font-extrabold text-[#222831]">
              {formatBDT(subtotal, true)}
            </span>
          </div>
          <Link
            href="/checkout"
            onClick={closeCart}
            className={`block w-full text-center py-3 rounded font-bold text-sm transition-colors ${
              items.length > 0
                ? 'bg-[#f48721] hover:bg-[#dd7312] text-white'
                : 'bg-slate-300 text-slate-500 pointer-events-none'
            }`}
          >
            Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
