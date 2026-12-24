'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore } from '@/store/cartStore';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';
import type { Product } from '@/types';

interface Props {
  product: Product;
  initialReviews: any[];
}

export default function ProductDetailClient({ product, initialReviews }: Props) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const gallery = Array.from(new Set([product.image, ...(product.images || [])].filter(Boolean)));
  const [selectedImg, setSelectedImg] = useState(gallery[0] || product.image);
  const [selectedVar, setSelectedVar] = useState(
    product.hasVariations && product.variations?.length ? product.variations[0] : null,
  );
  const [qty, setQty] = useState(1);
  const [liveStock, setLiveStock] = useState<number>(product.stock);
  const [activeTab, setActiveTab] = useState<'description' | 'reviews'>('description');
  const [reviews, setReviews] = useState<any[]>(initialReviews);

  // Review form state
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Live uncached stock verification on mount
  useEffect(() => {
    clientApi<{ stock: number }>(`/products/slug/${product.slug}/stock`).then((res) => {
      if (res.success && typeof res.data?.stock === 'number') {
        setLiveStock(res.data.stock);
      }
    });
  }, [product.slug]);

  const activePrice = selectedVar ? selectedVar.price : product.price;
  const activeStock = selectedVar ? selectedVar.stock : liveStock;
  const regularPrice = product.regularPrice > activePrice ? product.regularPrice : 0;
  const savePct = regularPrice > 0 ? Math.round(((regularPrice - activePrice) / regularPrice) * 100) : 0;

  const handleAddToCart = (redirectCheckout = false) => {
    if (activeStock <= 0) {
      toast.error('This item is currently out of stock');
      return;
    }
    addItem(
      {
        productId: product._id,
        slug: product.slug,
        title: product.title,
        image: product.image,
        price: activePrice,
        regularPrice: product.regularPrice,
        quantity: qty,
        variation: selectedVar?.label || '',
        maxStock: activeStock,
      },
      !redirectCheckout,
    );
    if (redirectCheckout) {
      router.push('/checkout');
    } else {
      toast.success(`Added ${qty} × ${product.title} to your cart`);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error('Please write your review comment');
      return;
    }
    setSubmittingReview(true);
    const res = await clientApi('/reviews', {
      method: 'POST',
      body: JSON.stringify({
        productSlug: product.slug,
        authorName: authorName.trim() || 'Verified Customer',
        rating,
        title: reviewTitle.trim(),
        comment: comment.trim(),
      }),
    });
    setSubmittingReview(false);
    if (res.success && res.data) {
      toast.success(res.message || 'Review submitted');
      if (res.data.status === 'approved') {
        setReviews((prev) => [res.data, ...prev]);
      }
      setAuthorName('');
      setReviewTitle('');
      setComment('');
      setRating(5);
    } else {
      toast.error(res.message || 'Could not submit review');
    }
  };

  const waMessage = encodeURIComponent(
    `Hello GhorerBazar, I want to order ${product.title} (${qty} pcs - ${formatBDT(activePrice * qty)}).`,
  );

  return (
    <div className="space-y-8">
      {/* Main Product Hero Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 lg:p-8 shadow-2xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Gallery */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
              {product.badges?.[0] && (
                <span className="absolute top-3 left-3 z-10 bg-[#f48721] text-white text-xs font-bold px-3 py-1 rounded-md shadow">
                  {product.badges[0]}
                </span>
              )}
              {savePct > 0 && (
                <span className="absolute top-3 right-3 z-10 bg-[#34be82] text-white text-xs font-bold px-3 py-1 rounded-md shadow">
                  Save {savePct}%
                </span>
              )}
              <img
                src={selectedImg}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImg(img)}
                    className={`w-18 h-18 rounded-lg overflow-hidden border-2 shrink-0 ${
                      selectedImg === img ? 'border-[#f48721]' : 'border-slate-200'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Info & Actions — Exact ghorerbazar.com PDP layout */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#041f1e] leading-tight">
                {product.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-600">
                <div className="flex items-center gap-1 text-[#f48721]">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="font-bold text-[#222831]">{product.rating || 4.9}</span>
                  <span className="text-slate-500">({reviews.length} Reviews)</span>
                </div>
                <span>·</span>
                <span>
                  Brand: <strong className="text-[#041f1e]">{product.brandName || 'Ghorer Bazar'}</strong>
                </span>
                {product.origin && (
                  <>
                    <span>·</span>
                    <span>Origin: <strong>{product.origin}</strong></span>
                  </>
                )}
                <span>·</span>
                <span className={activeStock > 0 ? 'text-emerald-600 font-bold' : 'text-red-600 font-bold'}>
                  {activeStock > 0 ? `In Stock (${activeStock} available)` : 'Out of Stock'}
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3 bg-orange-50/70 border border-orange-100 rounded-xl p-4">
              <span className="text-3xl font-extrabold text-[#f48721]">
                {formatBDT(activePrice, true)}
              </span>
              {regularPrice > 0 && (
                <span className="text-base text-slate-400 line-through">
                  {formatBDT(regularPrice, true)}
                </span>
              )}
              {savePct > 0 && (
                <span className="text-xs font-bold bg-[#34be82] text-white px-2.5 py-0.5 rounded-full">
                  Save {savePct}%
                </span>
              )}
            </div>

            {product.shortDescription && (
              <p className="text-sm text-slate-700 leading-relaxed">{product.shortDescription}</p>
            )}

            {/* Variations / Pack Size */}
            {product.hasVariations && product.variations && product.variations.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                  {product.customAttributeLabel || 'Select Pack / Variant'}:
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variations
                    .filter((v) => v.active !== false)
                    .map((v) => {
                      const active = selectedVar?.label === v.label;
                      return (
                        <button
                          key={v.label}
                          type="button"
                          onClick={() => setSelectedVar(v)}
                          className={`px-4 py-2 rounded-lg border text-sm font-semibold transition-all ${
                            active
                              ? 'border-[#f48721] bg-[#fff4ea] text-[#f48721]'
                              : 'border-slate-300 text-slate-700 hover:border-[#f48721]'
                          }`}
                        >
                          {v.label} — {formatBDT(v.price)}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Quantity & Live Line Total */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#222831]">Quantity:</span>
                <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-2 hover:bg-slate-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 font-bold text-sm">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(activeStock || 99, q + 1))}
                    className="px-3 py-2 hover:bg-slate-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-sm font-semibold text-slate-600">
                Total: <strong className="text-[#041f1e] text-base">{formatBDT(activePrice * qty, true)}</strong>
              </div>
            </div>

            {/* Primary CTA Buttons — Exact ghorerbazar.com buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={activeStock <= 0}
                onClick={() => handleAddToCart(false)}
                className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg bg-[#041f1e] hover:bg-[#083836] disabled:bg-slate-300 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                disabled={activeStock <= 0}
                onClick={() => handleAddToCart(true)}
                className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] disabled:bg-slate-300 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Buy Now</span>
              </button>
              <a
                href={`https://api.whatsapp.com/send/?phone=8801321208940&text=${waMessage}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order on WhatsApp</span>
              </a>
              <a
                href="tel:+8809642922922"
                className="flex items-center justify-center gap-2 py-3 px-5 rounded-lg border border-slate-300 hover:border-[#f48721] hover:text-[#f48721] text-[#222831] font-bold text-sm transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Call for order: 09642-922922</span>
              </a>
            </div>

            {/* Trust info bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#f48721] shrink-0" />
                <span>Inside Dhaka ৳70 (1–2 days) · Outside Dhaka ৳130 (2–4 days)</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#34be82] shrink-0" />
                <span>100% Pure &amp; Authentic · Cash On Delivery &amp; Happy Return</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Tabs: Description & Customer Reviews */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('description')}
            className={`py-4 px-4 text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'description'
                ? 'border-[#f48721] text-[#f48721]'
                : 'border-transparent text-slate-600 hover:text-[#041f1e]'
            }`}
          >
            Description
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`py-4 px-4 text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'reviews'
                ? 'border-[#f48721] text-[#f48721]'
                : 'border-transparent text-slate-600 hover:text-[#041f1e]'
            }`}
          >
            Customer Reviews ({reviews.length})
          </button>
        </div>

        <div className="p-5 sm:p-8">
          {activeTab === 'description' ? (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h2 className="text-lg font-bold text-[#041f1e] mb-3">Product Details</h2>
                <div className="space-y-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {product.description}
                </div>
              </div>

              {product.keyFeatures && product.keyFeatures.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-[#041f1e] mb-2.5">Key Features</h3>
                  <ul className="space-y-2">
                    {product.keyFeatures.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-[#34be82] mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {product.benefits && product.benefits.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-[#041f1e] mb-2.5">
                    Benefits of {product.title}
                  </h3>
                  <ul className="space-y-2">
                    {product.benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-[#f48721] mt-0.5 shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-sm text-slate-500">No reviews yet. Be the first to review this product!</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r._id} className="border border-slate-200 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-1.5">
                        <strong className="text-sm text-[#041f1e]">{r.authorName}</strong>
                        <div className="flex items-center gap-0.5 text-[#f48721]">
                          {Array.from({ length: r.rating || 5 }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                      {r.title && <p className="text-sm font-semibold text-slate-800 mb-1">{r.title}</p>}
                      <p className="text-sm text-slate-600">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSubmitReview} className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
                <h3 className="font-bold text-base text-[#041f1e]">Write a Product Review</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Your Name</label>
                  <input
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[#f48721]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className={`p-1.5 rounded border ${
                          rating >= n ? 'border-[#f48721] bg-orange-50 text-[#f48721]' : 'border-slate-200 text-slate-400'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${rating >= n ? 'fill-current' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Title (optional)</label>
                  <input
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Summary of your experience"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[#f48721]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Your Review *</label>
                  <textarea
                    required
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your honest feedback about taste, purity, and delivery..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[#f48721]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm disabled:opacity-60"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
