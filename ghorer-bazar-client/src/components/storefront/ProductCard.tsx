'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, Minus, Plus, ShoppingCart, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';
import type { Product } from '@/types';

interface ProductCardProps {
  product: Product;
  showBuyNow?: boolean;
}

export default function ProductCard({ product, showBuyNow = false }: ProductCardProps) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const user = useAuthStore((s) => s.user);

  const inCart = items.find((i) => i.slug === product.slug && !i.variation);
  const cartQty = inCart?.quantity || 0;
  const outOfStock = product.stock <= 0;

  const flagBadge = product.badges?.[0] || product.badgeText || '';
  const saveAmount =
    product.regularPrice > product.price ? product.regularPrice - product.price : 0;
  const saveLabel =
    product.discountBadge ||
    (saveAmount > 0 ? `Save ${Math.round((saveAmount / product.regularPrice) * 100)}%` : '');

  const handleAdd = (e: React.MouseEvent, openDrawer = true) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) {
      toast.error('This product is currently out of stock');
      return;
    }
    addItem(
      {
        productId: product._id,
        slug: product.slug,
        title: product.title,
        image: product.image,
        price: product.price,
        regularPrice: product.regularPrice,
        quantity: 1,
        maxStock: product.stock,
      },
      openDrawer,
    );
    toast.success(`Added ${product.title} to cart`);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) {
      toast.error('Out of stock');
      return;
    }
    if (!inCart) {
      addItem(
        {
          productId: product._id,
          slug: product.slug,
          title: product.title,
          image: product.image,
          price: product.price,
          regularPrice: product.regularPrice,
          quantity: 1,
          maxStock: product.stock,
        },
        false,
      );
    }
    router.push('/checkout');
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info('Please sign in to save items to your wishlist');
      router.push('/login');
      return;
    }
    const res = await clientApi(`/users/me/wishlist/${product._id}`, { method: 'POST' });
    if (res.success) {
      toast.success(res.message || 'Wishlist updated');
    }
  };

  return (
    <div className="group relative flex flex-col justify-between bg-white border border-slate-200 rounded-md p-2.5 sm:p-3 transition-all duration-200 hover:shadow-md hover:border-[#f48721]/50 h-full">
      {/* Top badges */}
      {flagBadge && (
        <span className="absolute top-2 left-2 z-10 bg-[#f48721] text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-xs">
          {flagBadge}
        </span>
      )}
      {saveLabel && (
        <span className="absolute top-2 right-2 z-10 bg-[#34be82] text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-xs">
          {saveLabel}
        </span>
      )}

      {/* Image */}
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-square w-full overflow-hidden rounded bg-slate-50 mb-2.5"
        >
          <img
            src={product.image}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {outOfStock && (
            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
              <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded">
                Out of Stock
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleWishlist}
            aria-label="Toggle wishlist"
            className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white/90 hover:bg-[#f48721] hover:text-white text-slate-600 flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-all"
          >
            <Heart className="w-4 h-4" />
          </button>
        </Link>

        {/* Title */}
        <Link
          href={`/products/${product.slug}`}
          className="block text-[13px] sm:text-[14px] font-semibold text-[#222831] hover:text-[#f48721] line-clamp-2 min-h-[2.4rem] leading-snug mb-1.5 transition-colors"
        >
          {product.title}
        </Link>

        {/* Price Row */}
        <div className="flex items-baseline gap-2 mb-3 flex-wrap">
          <span className="text-[15px] sm:text-[16px] font-bold text-[#222831]">
            {formatBDT(product.price)}
          </span>
          {product.regularPrice > product.price && (
            <span className="text-xs text-slate-400 line-through">
              {formatBDT(product.regularPrice)}
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons — Exact Ghorer Bazar Card Style-6 */}
      <div className="space-y-1.5 mt-auto">
        {cartQty > 0 ? (
          <div className="flex items-center justify-between border border-[#f48721] rounded bg-[#fff7ef] overflow-hidden">
            <button
              type="button"
              onClick={() => updateQuantity(product.slug, cartQty - 1)}
              className="px-3 py-1.5 text-[#f48721] hover:bg-[#f48721] hover:text-white transition-colors"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-bold text-[#222831]">{cartQty} in cart</span>
            <button
              type="button"
              onClick={() => updateQuantity(product.slug, cartQty + 1)}
              className="px-3 py-1.5 text-[#f48721] hover:bg-[#f48721] hover:text-white transition-colors"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={outOfStock}
            onClick={(e) => handleAdd(e, true)}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded text-xs sm:text-[13px] font-semibold bg-[#f48721] hover:bg-[#dd7312] disabled:bg-slate-300 text-white transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Add To Cart</span>
          </button>
        )}

        {showBuyNow && (
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleBuyNow}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded text-xs sm:text-[13px] font-semibold border border-[#041f1e] text-[#041f1e] hover:bg-[#041f1e] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Buy now</span>
          </button>
        )}
      </div>
    </div>
  );
}
