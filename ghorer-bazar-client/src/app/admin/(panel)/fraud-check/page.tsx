'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, Ban, ExternalLink, Search, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

function FraudCheckContent() {
  const sp = useSearchParams();
  const initialPhone = sp.get('phone') || '';
  const [phone, setPhone] = useState(initialPhone);
  const [result, setResult] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  const runCheck = async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    const res = await clientApi(`/customers/fraud-check?phone=${encodeURIComponent(clean)}`);
    setLoading(false);
    if (res.success) setResult(res.data);
    else toast.error(res.message || 'Check failed');
  };

  useEffect(() => {
    if (initialPhone) void runCheck(initialPhone);
  }, [initialPhone]);

  const handleBlock = async () => {
    if (!result?.phone) return;
    const res = await clientApi('/customers/blocked', {
      method: 'POST',
      body: JSON.stringify({
        phone: result.phone,
        reason: `Blocked via Fraud Check (${result.successRate}% delivery ratio, ${result.source})`,
      }),
    });
    if (res.success) {
      toast.success(`Blocked ${result.phone}`);
      setResult({ ...result, isBlocked: true });
    } else {
      toast.error(res.message || 'Could not block number');
    }
  };

  const riskBadgeClass =
    result?.riskLevel === 'SAFE'
      ? 'bg-emerald-100 text-emerald-700'
      : result?.riskLevel === 'WARNING'
        ? 'bg-amber-100 text-amber-700'
        : result?.riskLevel === 'HIGH_RISK'
          ? 'bg-red-100 text-red-700'
          : 'bg-slate-100 text-slate-700';

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-[#e7eaf0] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-[#f48721]" />
            <div>
              <h1 className="text-xl font-extrabold text-[#0f172a]">Courier History &amp; Fraud Checker</h1>
              <p className="text-xs text-[#64748b]">
                Verify real nationwide BD courier delivery ratios (BDCourier API) and your store&apos;s order history before dispatching COD orders
              </p>
            </div>
          </div>
          <Link
            href="/admin/integrations"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#f48721] hover:underline"
          >
            <span>Configure BDCourier API</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void runCheck(phone); }} className="flex gap-2.5">
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter 11-digit BD mobile number (e.g. 017XXXXXXXX)"
            className="flex-1 border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#f48721]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Check Number'}</span>
          </button>
        </form>
      </div>

      {!result && !loading && (
        <div className="bg-white border border-[#e7eaf0] rounded-2xl p-10 text-center space-y-2">
          <ShieldQuestion className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#0f172a]">Enter a customer phone number above</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Checks live parcel delivery records across Steadfast, Pathao, RedX &amp; Paperfly via BDCourier API alongside your real Ghorer Bazar order history.
          </p>
        </div>
      )}

      {result && (
        <div className="bg-white border border-[#e7eaf0] rounded-2xl p-6 space-y-6">
          {/* Source / Configuration Notices */}
          {result.source === 'LOCAL_ONLY' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">BDCourier API key not configured — showing real local store history only</p>
                  <p className="text-amber-800 mt-0.5">
                    Connect your BDCourier API key in Admin → Integrations → Couriers to inspect nationwide Steadfast, Pathao, RedX &amp; Paperfly delivery history.
                  </p>
                </div>
              </div>
              <Link
                href="/admin/integrations"
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0"
              >
                Connect API Key
              </Link>
            </div>
          )}

          {result.source === 'BDCOURIER_ERROR' && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-900">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Live BDCourier API Error — showing real local store history only</p>
                <p className="text-red-800 mt-0.5">{result.externalError || 'Could not retrieve data from BDCourier API.'}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[#0f172a]">{result.phone}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Source:{' '}
                <strong className={result.source === 'BDCOURIER_LIVE' ? 'text-emerald-700' : 'text-slate-700'}>
                  {result.source === 'BDCOURIER_LIVE'
                    ? 'BDCourier Live API'
                    : result.source === 'BDCOURIER_ERROR'
                      ? 'BDCourier Error (Local Fallback)'
                      : 'Local Store History Only'}
                </strong>{' '}
                · Checked {new Date(result.checkedAt).toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 ${riskBadgeClass}`}>
                <ShieldCheck className="w-4 h-4" />
                {result.riskLevel === 'UNKNOWN'
                  ? 'No Completed History (UNKNOWN)'
                  : `${result.successRate}% Delivery Ratio (${result.riskLevel})`}
              </span>
              {!result.isBlocked ? (
                <button
                  type="button"
                  onClick={handleBlock}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" /> Block Number
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold">Already Blocked</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">{result.source === 'BDCOURIER_LIVE' ? 'Total Courier Parcels' : 'Store Orders'}</p>
              <p className="text-2xl font-extrabold mt-1">{result.totalParcels}</p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-xs text-emerald-700">Delivered</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{result.delivered}</p>
            </div>
            <div className="p-4 rounded-xl bg-red-50 border border-red-200">
              <p className="text-xs text-red-700">Cancelled / Returned</p>
              <p className="text-2xl font-extrabold text-red-700 mt-1">{result.cancelled}</p>
            </div>
          </div>

          {result.couriers?.length > 0 && (
            <div>
              <h3 className="font-bold text-sm text-[#0f172a] mb-3">Nationwide Courier Breakdown (BDCourier Live)</h3>
              <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 text-[#64748b] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Courier</th>
                    <th className="px-4 py-2.5">Total</th>
                    <th className="px-4 py-2.5">Delivered</th>
                    <th className="px-4 py-2.5">Cancelled</th>
                    <th className="px-4 py-2.5">Success Ratio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.couriers.map((c: any) => (
                    <tr key={c.name}>
                      <td className="px-4 py-2.5 font-bold">{c.name}</td>
                      <td className="px-4 py-2.5">{c.total}</td>
                      <td className="px-4 py-2.5 text-emerald-700 font-bold">{c.delivered}</td>
                      <td className="px-4 py-2.5 text-red-600 font-bold">{c.cancelled}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-[#34be82]" style={{ width: `${Math.min(100, c.ratio)}%` }} />
                          </div>
                          <span className="font-bold">{c.ratio}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <h3 className="font-bold text-sm text-[#0f172a] mb-2">
              Ghorer Bazar Store Order History ({result.localOrders?.length || 0})
            </h3>
            {result.localOrders?.length > 0 ? (
              <div className="space-y-1.5 text-xs">
                {result.localOrders.map((o: any) => (
                  <Link
                    key={o._id}
                    href={`/admin/orders/${o._id}`}
                    className="flex justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-orange-50/70 transition-colors"
                  >
                    <span>
                      <strong>{o.orderId}</strong> — {o.customer?.name} ({o.status}) · {new Date(o.createdAt).toLocaleDateString()}
                    </span>
                    <strong>{formatBDT(o.financials?.total)}</strong>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-3">
                No orders found for this mobile number in your store database yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminFraudCheckPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading fraud checker...</div>}>
      <FraudCheckContent />
    </Suspense>
  );
}
