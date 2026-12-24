'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, Truck, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { BD_DISTRICTS, formatBDT } from '@/lib/bdDistricts';
import type { LandingPage } from '@/types';

export default function LandingPageView({ lp }: { lp: LandingPage }) {
  const linked = lp.productId && typeof lp.productId === 'object' ? lp.productId : null;
  const price = Number(lp.salePrice ?? linked?.price ?? lp.regularPrice ?? 0);
  const regularPrice = Number(lp.regularPrice ?? linked?.regularPrice ?? price);
  const heroImg = lp.heroImage || linked?.image || '/media/company_logo_qJaKf1768887846.png';

  const [qty, setQty] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [submitting, setSubmitting] = useState(false);
  const [doneOrder, setDoneOrder] = useState<any | null>(null);

  const delivery = district === 'Dhaka' ? 70 : 130;
  const total = price * qty + (price * qty >= 2500 ? 0 : delivery);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await clientApi('/orders', {
      method: 'POST',
      body: JSON.stringify({
        customer: { name, phone, address, district },
        items: [
          {
            productId: linked?._id || undefined,
            slug: lp.productSlug || lp.slug,
            title: lp.title,
            quantity: qty,
            unitPrice: price,
            image: heroImg,
          },
        ],
        paymentMethod: 'COD',
        paymentPlan: 'COD',
        source: 'LANDING_PAGE',
        landingPageSlug: lp.slug,
      }),
    });
    setSubmitting(false);
    if (res.success && res.data) {
      setDoneOrder(res.data);
      toast.success(`অর্ডার কনফার্ম হয়েছে! Order ID: ${res.data.orderId}`);
    } else {
      toast.error(res.message || 'Order failed');
    }
  };

  return (
    <div className="bg-slate-50 py-8 sm:py-12">
      <div className="max-w-5xl mx-auto px-4 space-y-10">
        {/* Hero */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-4">
            {lp.badgeText && (
              <span className="inline-block w-fit bg-[#f48721] text-white text-xs font-bold px-3 py-1 rounded-full">
                {lp.badgeText}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#041f1e] leading-snug">
              {lp.title}
            </h1>
            {lp.shortDescription && (
              <p className="text-sm text-slate-600 leading-relaxed">{lp.shortDescription}</p>
            )}
            {lp.sections?.pricing !== false && (
              <div className="flex items-baseline gap-3 pt-1">
                <span className="text-3xl font-extrabold text-[#f48721]">{formatBDT(price)}</span>
                {regularPrice > price && (
                  <span className="text-base text-slate-400 line-through">{formatBDT(regularPrice)}</span>
                )}
                {lp.discountText && (
                  <span className="text-xs font-bold bg-[#34be82] text-white px-2.5 py-0.5 rounded-full">
                    {lp.discountText}
                  </span>
                )}
              </div>
            )}
            <a
              href="#lp-order-form"
              className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#f48721] hover:bg-[#dd7312] text-white font-extrabold text-sm shadow-md w-full sm:w-fit"
            >
              <Zap className="w-4 h-4" />
              <span>{lp.ctaText || 'অর্ডার করুন'}</span>
            </a>
            {lp.ctaNote && <p className="text-xs text-slate-500">{lp.ctaNote}</p>}
          </div>
          <div className="lg:col-span-6 bg-slate-100">
            <img src={heroImg} alt={lp.title} className="w-full h-full object-cover max-h-[460px]" />
          </div>
        </section>

        {/* Benefits / Features */}
        {lp.sections?.benefits !== false && lp.features && lp.features.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="text-xl font-extrabold text-[#041f1e] text-center">কেন আমাদের পণ্য সেরা?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {lp.features.map((f, i) => (
                <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-orange-50/50 border border-orange-100">
                  <CheckCircle2 className="w-5 h-5 text-[#f48721] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-sm text-[#041f1e]">{f.title}</h3>
                    <p className="text-xs text-slate-600 mt-1">{f.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Detailed description & Specs */}
        {lp.sections?.details !== false && lp.description && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-extrabold text-[#041f1e]">বিস্তারিত বিবরণ</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{lp.description}</p>
            {lp.specs && lp.specs.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {lp.specs.map((s, i) => (
                  <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-bold text-[#041f1e]">{s.title}: </span>
                    <span className="text-slate-600">{s.body}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* One-page Checkout Section */}
        {lp.sections?.order !== false && (
          <section id="lp-order-form" className="bg-white border-2 border-[#f48721] rounded-2xl p-6 sm:p-8 shadow-md">
            {doneOrder ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h2 className="text-2xl font-extrabold text-[#041f1e]">অর্ডার সফলভাবে গ্রহণ করা হয়েছে!</h2>
                <p className="text-sm text-slate-600">
                  Order ID: <strong>{doneOrder.orderId}</strong> · Total: <strong>{formatBDT(doneOrder.financials.total)}</strong>
                </p>
                <Link
                  href={`/track/order?id=${doneOrder.orderId}`}
                  className="inline-block px-5 py-2.5 rounded-lg bg-[#041f1e] text-white text-xs font-bold"
                >
                  Track Order
                </Link>
              </div>
            ) : (
              <form onSubmit={handleOrder} className="space-y-5">
                <div className="text-center">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#041f1e]">
                    অর্ডার করতে নিচের ফর্মটি পূরণ করুন
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">{lp.deliveryInfo || lp.shippingInfo}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="আপনার পূর্ণ নাম *"
                    className="border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#f48721]"
                  />
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="মোবাইল নম্বর (01XXXXXXXXX) *"
                    className="border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#f48721]"
                  />
                  <input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="সম্পূর্ণ ঠিকানা (বাসা, রোড, এলাকা) *"
                    className="sm:col-span-2 border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#f48721]"
                  />
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="border border-slate-300 rounded-lg px-4 py-3 text-sm bg-white outline-none focus:border-[#f48721]"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <div className="flex items-center justify-between border border-slate-300 rounded-lg px-4 py-2 text-sm">
                    <span className="font-semibold">পরিমাণ:</span>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-2 py-0.5 bg-slate-100 rounded font-bold">−</button>
                      <span className="font-extrabold">{qty}</span>
                      <button type="button" onClick={() => setQty((q) => q + 1)} className="px-2 py-0.5 bg-slate-100 rounded font-bold">+</button>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-50 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-slate-700">
                    {lp.title} × {qty} + Delivery ({price * qty >= 2500 ? 'Free' : formatBDT(delivery)})
                  </span>
                  <span className="text-xl font-extrabold text-[#f48721]">সর্বমোট: {formatBDT(total)}</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-xl bg-[#f48721] hover:bg-[#dd7312] text-white font-extrabold text-base shadow-lg cursor-pointer"
                >
                  {submitting ? 'অর্ডার প্রসেস হচ্ছে...' : `${lp.ctaText || 'অর্ডার কনফার্ম করুন'} — ${formatBDT(total)}`}
                </button>

                <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Truck className="w-4 h-4 text-[#f48721]" /> Cash On Delivery</span>
                  <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-[#34be82]" /> 100% Authentic Guarantee</span>
                </div>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
