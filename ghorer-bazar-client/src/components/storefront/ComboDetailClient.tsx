'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ShoppingCart, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore } from '@/store/cartStore';
import { formatBDT } from '@/lib/bdDistricts';
import type { Combo } from '@/types';

export default function ComboDetailClient({ combo }: { combo: Combo }) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const handleAdd = (buyNow = false) => {
    addItem(
      {
        productId: combo._id,
        slug: combo.slug,
        title: combo.title,
        image: combo.image,
        price: combo.price,
        regularPrice: combo.originalPrice,
        quantity: 1,
        variation: 'Combo Pack',
        maxStock: combo.stock,
      },
      !buyNow,
    );
    if (buyNow) router.push('/checkout');
    else toast.success(`Added ${combo.title} to cart`);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5">
        <div className="relative aspect-square rounded-xl overflow-hidden border border-slate-200">
          {combo.saveBadge && (
            <span className="absolute top-3 left-3 z-10 bg-[#34be82] text-white text-xs font-bold px-3 py-1 rounded">
              {combo.saveBadge}
            </span>
          )}
          <img src={combo.image} alt={combo.title} className="w-full h-full object-cover" />
        </div>
      </div>
      <div className="lg:col-span-7 space-y-5">
        <div>
          <span className="inline-block bg-[#f48721] text-white text-xs font-bold px-3 py-1 rounded-full mb-2">
            Combo Offer
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#041f1e]">{combo.title}</h1>
        </div>
        <div className="flex items-baseline gap-3 bg-orange-50 border border-orange-100 rounded-xl p-4">
          <span className="text-3xl font-extrabold text-[#f48721]">{formatBDT(combo.price, true)}</span>
          {combo.originalPrice > combo.price && (
            <span className="text-base text-slate-400 line-through">{formatBDT(combo.originalPrice, true)}</span>
          )}
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">{combo.description}</p>
        {combo.items && combo.items.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#041f1e]">What&apos;s Included:</h3>
            {combo.items.map((it, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-[#34be82]" />
                <span>{it.title} × {it.quantity}</span>
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleAdd(false)}
            className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg bg-[#041f1e] hover:bg-[#083836] text-white font-bold text-sm"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Add Combo to Cart</span>
          </button>
          <button
            type="button"
            onClick={() => handleAdd(true)}
            className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm"
          >
            <Zap className="w-4 h-4" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
