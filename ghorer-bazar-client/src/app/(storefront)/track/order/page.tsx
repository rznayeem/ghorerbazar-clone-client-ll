'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Package, PackageSearch, Search, Truck } from 'lucide-react';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

const STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const paymentFlag = searchParams.get('payment') || '';
  const [query, setQuery] = useState(initialId);
  const [order, setOrder] = useState<any | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const performTrack = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    const res = await clientApi(`/orders/track/${encodeURIComponent(clean)}`);
    setLoading(false);
    setOrder(res.success ? res.data : null);
  };

  useEffect(() => {
    if (initialId) void performTrack(initialId);
  }, [initialId]);

  const currentIdx = order ? STEPS.indexOf(order.status) : -1;

  return (
    <div className="bg-slate-50/70 py-10 min-h-[75vh]">
      <div className="max-w-3xl mx-auto px-4 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center shadow-2xs space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f48721] bg-orange-50 px-3 py-1 rounded-full">
            <Truck className="w-3.5 h-3.5" />
            <span>Live Order Tracking</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#041f1e]">Track Your Order</h1>
          <p className="text-sm text-slate-600">
            Enter your Ghorer Bazar Order ID, Invoice Number, or Courier Tracking Code for real-time shipment updates.
          </p>
          {paymentFlag === 'success' && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-bold text-emerald-800 max-w-lg mx-auto">
              Online payment verified successfully! Your order is confirmed.
            </div>
          )}
          {(paymentFlag === 'failed' || paymentFlag === 'cancelled' || paymentFlag === 'verification_failed') && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-bold text-amber-800 max-w-lg mx-auto">
              Online payment was not completed ({paymentFlag.replace(/_/g, ' ')}). Your order is saved — contact support or pay on delivery.
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void performTrack(query);
            }}
            className="flex gap-2 max-w-lg mx-auto pt-2"
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Order ID (e.g. GB-1001) or Tracking Code"
              className="flex-1 border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#f48721]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm flex items-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? '...' : 'Search'}</span>
            </button>
          </form>
        </div>

        {searched && !loading && !order && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <PackageSearch className="w-12 h-12 text-slate-300 mx-auto" />
            <h2 className="text-lg font-bold text-[#041f1e]">Order Not Found</h2>
            <p className="text-sm text-slate-600">
              We couldn&apos;t find an order with that number. Please double-check and try again.
            </p>
            <Link
              href="/"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#041f1e] text-white text-xs font-bold"
            >
              Back to Shopping
            </Link>
          </div>
        )}

        {order && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs text-slate-500">Order ID</p>
                <h2 className="text-xl font-extrabold text-[#041f1e]">{order.orderId}</h2>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-[#f48721]">
                {order.status}
              </span>
            </div>

            {/* Progress Stepper */}
            <div className="grid grid-cols-5 gap-2">
              {STEPS.map((st, idx) => {
                const done = currentIdx >= idx && order.status !== 'CANCELLED';
                return (
                  <div key={st} className="text-center space-y-1.5">
                    <div
                      className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center text-xs font-bold ${
                        done ? 'bg-[#34be82] text-white' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    <p className={`text-[11px] font-semibold ${done ? 'text-[#041f1e]' : 'text-slate-400'}`}>
                      {st}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Courier & Customer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-4 text-xs">
              <div className="space-y-1">
                <p className="font-bold text-[#041f1e]">Delivery Details</p>
                <p>{order.customer?.name}</p>
                <p>{order.customer?.phone}</p>
                <p>{order.customer?.address}, {order.customer?.district}</p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-[#041f1e]">Shipment &amp; Payment</p>
                <p>Courier: <strong>{order.courier?.provider || 'STEADFAST'}</strong></p>
                {order.courier?.trackingCode && (
                  <p>Tracking Code: <strong>{order.courier.trackingCode}</strong></p>
                )}
                <p>Payment: <strong>{order.payment?.method} ({order.payment?.status})</strong></p>
                <p>Total: <strong className="text-[#f48721]">{formatBDT(order.financials?.total, true)}</strong></p>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                <span>Ordered Items</span>
              </p>
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg">
                {(order.items || []).map((it: any, i: number) => (
                  <div key={i} className="p-3 flex items-center justify-between text-sm">
                    <span className="font-medium text-[#222831]">
                      {it.title} × {it.quantity}
                    </span>
                    <span className="font-bold">{formatBDT(it.unitPrice * it.quantity, true)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading order tracker...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
