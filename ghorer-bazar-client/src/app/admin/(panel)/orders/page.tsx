'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { BD_DISTRICTS, formatBDT } from '@/lib/bdDistricts';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [paymentMethod, setPaymentMethod] = useState('all');
  const [district, setDistrict] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [checkingAll, setCheckingAll] = useState(false);

  const load = async () => {
    const sp = new URLSearchParams({ limit: '100' });
    if (search.trim()) sp.set('search', search.trim());
    if (status !== 'all') sp.set('status', status);
    if (paymentMethod !== 'all') sp.set('paymentMethod', paymentMethod);
    if (district !== 'all') sp.set('district', district);
    if (dateFrom) sp.set('dateFrom', dateFrom);
    if (dateTo) sp.set('dateTo', dateTo);
    const res = await clientApi<any[]>(`/orders?${sp.toString()}`);
    if (res.success) setOrders(res.data || []);
  };

  useEffect(() => { void load(); }, []);

  const checkSingleRatio = async (orderId: string) => {
    const res = await clientApi(`/orders/${orderId}/check-fraud`, { method: 'POST' });
    if (res.success) {
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, fraudCheck: res.data } : o)));
      toast.success('Courier ratio refreshed');
    }
  };

  const checkAllRatios = async () => {
    setCheckingAll(true);
    for (const o of orders.slice(0, 20)) {
      const res = await clientApi(`/orders/${o._id}/check-fraud`, { method: 'POST' });
      if (res.success) {
        setOrders((prev) => prev.map((x) => (x._id === o._id ? { ...x, fraudCheck: res.data } : x)));
      }
    }
    setCheckingAll(false);
    toast.success('Checked courier ratios for visible rows');
  };

  const handleBulkDelete = async () => {
    if (!selected.length || !confirm(`Delete ${selected.length} selected order(s)?`)) return;
    const res = await clientApi('/orders/bulk-delete', { method: 'POST', body: JSON.stringify({ ids: selected }) });
    if (res.success) {
      toast.success(res.message);
      setSelected([]);
      await load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Orders</h1>
          <p className="text-xs text-[#64748b]">{orders.length} order(s) · courier ratio fraud check, invoice view &amp; dispatch</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={checkingAll}
            onClick={checkAllRatios}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white text-xs font-bold"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{checkingAll ? 'Checking...' : 'Check courier ratio for all rows'}</span>
          </button>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Selected ({selected.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <form onSubmit={(e) => { e.preventDefault(); void load(); }} className="bg-white border border-[#e7eaf0] rounded-xl p-4 grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order / Customer / Phone" className="col-span-2 sm:col-span-1 border border-slate-300 rounded-lg px-3 py-2" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
          <option value="all">All status</option>
          {['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'RETURNED', 'CANCELLED'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
          <option value="all">All payment</option>
          {['COD', 'BKASH', 'NAGAD', 'ONLINE', 'CASH'].map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={district} onChange={(e) => setDistrict(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
          <option value="all">All districts</option>
          {BD_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2" />
        <div className="flex gap-2">
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="flex-1 min-w-0 border border-slate-300 rounded-lg px-2 py-2" />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#f48721] text-white font-bold">Filter</button>
        </div>
      </form>

      {/* Orders Table (Exact columns: Select, Order, Customer, Courier ratio, District, Payment, Total, Status, Placed, Actions) */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr>
              <th className="px-3 py-3"><input type="checkbox" checked={orders.length > 0 && selected.length === orders.length} onChange={(e) => setSelected(e.target.checked ? orders.map((o) => o._id) : [])} /></th>
              <th className="px-3 py-3">Order</th>
              <th className="px-3 py-3">Customer</th>
              <th className="px-3 py-3">Courier ratio</th>
              <th className="px-3 py-3">District</th>
              <th className="px-3 py-3">Payment</th>
              <th className="px-3 py-3">Total</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Placed</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => {
              const rate = o.fraudCheck?.successRate;
              const badgeTone =
                o.fraudCheck?.riskLevel === 'SAFE'
                  ? 'bg-emerald-50 text-emerald-700'
                  : o.fraudCheck?.riskLevel === 'WARNING'
                    ? 'bg-amber-50 text-amber-700'
                    : o.fraudCheck?.riskLevel === 'HIGH_RISK'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-slate-100 text-slate-600';
              return (
                <tr key={o._id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-3"><input type="checkbox" checked={selected.includes(o._id)} onChange={(e) => setSelected(e.target.checked ? [...selected, o._id] : selected.filter((id) => id !== o._id))} /></td>
                  <td className="px-3 py-3">
                    <Link href={`/admin/orders/${o._id}`} className="font-bold text-[#f48721] hover:underline">{o.orderId}</Link>
                    <span className="block text-[10px] text-slate-400">{o.source}</span>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-bold text-[#0f172a]">{o.customer?.name}</p>
                    <p className="text-[11px] text-slate-500">{o.customer?.phone}</p>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      {typeof rate === 'number' && rate > 0 ? (
                        <span className={`px-2 py-0.5 rounded font-bold ${badgeTone}`}>
                          {rate}% ({o.fraudCheck.delivered}/{o.fraudCheck.totalParcels})
                        </span>
                      ) : null}
                      <button type="button" onClick={() => checkSingleRatio(o._id)} className="px-2 py-0.5 rounded border border-slate-300 hover:border-[#f48721] text-[10px] font-bold">
                        Check
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-3">{o.customer?.district}</td>
                  <td className="px-3 py-3">
                    <span className="font-bold">{o.payment?.method}</span>
                    <span className="block text-[10px] text-slate-400">{o.payment?.status}</span>
                  </td>
                  <td className="px-3 py-3 font-extrabold text-[#0f172a]">{formatBDT(o.financials?.total)}</td>
                  <td className="px-3 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-[#f48721]">{o.status}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-500 whitespace-nowrap">{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td className="px-3 py-3 text-right">
                    <Link href={`/admin/orders/${o._id}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#041f1e] hover:bg-[#f48721] text-white font-bold">
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
