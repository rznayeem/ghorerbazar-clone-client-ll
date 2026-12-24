'use client';

import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

const TABS = [
  { id: 'sales', label: 'Sales' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'orders', label: 'Orders' },
  { id: 'customers', label: 'Customers' },
  { id: 'products', label: 'Products' },
] as const;

export default function AdminReportsPage() {
  const [tab, setTab] = useState<'sales' | 'revenue' | 'orders' | 'customers' | 'products'>('sales');
  const [range, setRange] = useState('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('all');
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    setLoading(true);
    const sp = new URLSearchParams({ range, status });
    if (from) sp.set('from', from);
    if (to) sp.set('to', to);
    const res = await clientApi(`/analytics/reports?${sp.toString()}`);
    if (res.success) setData(res.data);
    setLoading(false);
  };

  useEffect(() => {
    void loadReports();
  }, []);

  const exportCsv = () => {
    if (!data) return;
    let rows: any[] = [];
    if (tab === 'customers') rows = data.customers || [];
    else if (tab === 'products') rows = data.products || [];
    else if (tab === 'orders') rows = (data.orders || []).map((o: any) => ({ orderId: o.orderId, customer: o.customer?.name, district: o.customer?.district, status: o.status, payment: o.payment?.method, total: o.financials?.total }));
    else rows = data.revenuePerDay || [];
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghorer-bazar-${tab}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Analytics &amp; Reports</h1>
          <p className="text-xs text-[#64748b]">Sales, revenue margins, order breakdowns, customer LTV, and product profitability</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white text-xs font-bold"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Tabs + Filters */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                tab === t.id ? 'bg-[#f48721] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadReports();
          }}
          className="flex flex-wrap items-end gap-3 text-xs"
        >
          <div>
            <label className="block font-bold text-slate-600 mb-1">Range</label>
            <select value={range} onChange={(e) => setRange(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="7d">Last 7 days</option>
              <option value="14d">Last 14 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          {tab === 'orders' && (
            <div>
              <label className="block font-bold text-slate-600 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
                <option value="all">All statuses</option>
                {['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'RETURNED', 'CANCELLED'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          )}
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#f48721] text-white font-bold">Apply</button>
          <button
            type="button"
            onClick={() => {
              setRange('30d');
              setFrom('');
              setTo('');
              setStatus('all');
              setTimeout(() => void loadReports(), 0);
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-slate-600 font-semibold"
          >
            Reset
          </button>
        </form>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4">
          <p className="text-xs text-[#64748b]">Gross Sales</p>
          <p className="text-xl font-extrabold text-[#0f172a] mt-1">{formatBDT(s.grossSales)}</p>
        </div>
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4">
          <p className="text-xs text-[#64748b]">Product Cost</p>
          <p className="text-xl font-extrabold text-slate-700 mt-1">{formatBDT(s.productCost)}</p>
        </div>
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4">
          <p className="text-xs text-[#64748b]">Gross Profit</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">{formatBDT(s.grossProfit)}</p>
        </div>
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4">
          <p className="text-xs text-[#64748b]">Orders / AOV</p>
          <p className="text-xl font-extrabold text-[#f48721] mt-1">{s.orders || 0} · {formatBDT(s.avgOrderValue)}</p>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Generating report...</div>
      ) : (
        <>
          {(tab === 'sales' || tab === 'revenue') && (
            <div className="bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-4">
              <h2 className="font-bold text-base text-[#0f172a]">Revenue per day</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.revenuePerDay || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => formatBDT(Number(v))} />
                    <Bar dataKey="revenue" fill="#f48721" radius={[4, 4, 0, 0]} name="Revenue" />
                    {tab === 'revenue' && <Bar dataKey="profit" fill="#34be82" radius={[4, 4, 0, 0]} name="Gross Profit" />}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {tab === 'sales' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-hidden">
                <div className="px-4 py-3 font-bold text-sm border-b border-[#e7eaf0]">By Status</div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-[#64748b]"><tr><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5">Orders</th><th className="px-4 py-2.5">Revenue</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data?.byStatus || []).map((r: any) => (
                      <tr key={r.status}><td className="px-4 py-2.5 font-bold">{r.status}</td><td className="px-4 py-2.5">{r.orders}</td><td className="px-4 py-2.5 font-bold">{formatBDT(r.revenue)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-hidden">
                <div className="px-4 py-3 font-bold text-sm border-b border-[#e7eaf0]">By District</div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-[#64748b]"><tr><th className="px-4 py-2.5">District</th><th className="px-4 py-2.5">Orders</th><th className="px-4 py-2.5">Revenue</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data?.byDistrict || []).map((r: any) => (
                      <tr key={r.district}><td className="px-4 py-2.5 font-bold">{r.district}</td><td className="px-4 py-2.5">{r.orders}</td><td className="px-4 py-2.5 font-bold">{formatBDT(r.revenue)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'revenue' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-[#64748b]">
                    <tr>
                      <th className="px-4 py-3">Month</th>
                      <th className="px-4 py-3">Orders</th>
                      <th className="px-4 py-3">Total sales</th>
                      <th className="px-4 py-3">Product cost</th>
                      <th className="px-4 py-3">Revenue (Profit)</th>
                      <th className="px-4 py-3">Delivery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data?.byMonth || []).map((m: any) => (
                      <tr key={m.month}>
                        <td className="px-4 py-3 font-bold">{m.month}</td>
                        <td className="px-4 py-3">{m.orders}</td>
                        <td className="px-4 py-3 font-semibold">{formatBDT(m.totalSales)}</td>
                        <td className="px-4 py-3">{formatBDT(m.productCost)}</td>
                        <td className="px-4 py-3 font-bold text-emerald-600">{formatBDT(m.revenue)}</td>
                        <td className="px-4 py-3">{formatBDT(m.delivery)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 font-bold text-sm border-b border-[#e7eaf0]">By Payment Method</div>
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[#64748b]"><tr><th className="px-4 py-2">Method</th><th className="px-4 py-2">Orders</th><th className="px-4 py-2">Total</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.byPaymentMethod || []).map((r: any) => (
                        <tr key={r.method}><td className="px-4 py-2 font-bold">{r.method}</td><td className="px-4 py-2">{r.orders}</td><td className="px-4 py-2 font-bold">{formatBDT(r.revenue)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 font-bold text-sm border-b border-[#e7eaf0]">By Payment Status</div>
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[#64748b]"><tr><th className="px-4 py-2">Payment status</th><th className="px-4 py-2">Orders</th><th className="px-4 py-2">Total</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.byPaymentStatus || []).map((r: any) => (
                        <tr key={r.paymentStatus}><td className="px-4 py-2 font-bold">{r.paymentStatus}</td><td className="px-4 py-2">{r.orders}</td><td className="px-4 py-2 font-bold">{formatBDT(r.revenue)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-[#64748b]">
                  <tr>
                    <th className="px-4 py-3">Order</th><th className="px-4 py-3">Placed</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">District</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.orders || []).map((o: any) => (
                    <tr key={o._id}>
                      <td className="px-4 py-3 font-bold text-[#f48721]">{o.orderId}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 font-semibold">{o.customer?.name}</td>
                      <td className="px-4 py-3">{o.customer?.district}</td>
                      <td className="px-4 py-3 font-bold">{o.status}</td>
                      <td className="px-4 py-3">{o.payment?.method} ({o.payment?.status})</td>
                      <td className="px-4 py-3 font-bold">{formatBDT(o.financials?.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'customers' && (
            <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-[#64748b]">
                  <tr>
                    <th className="px-4 py-3">Customer</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">District</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Total spent</th><th className="px-4 py-3">First order</th><th className="px-4 py-3">Last order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.customers || []).map((c: any) => (
                    <tr key={c.phone}>
                      <td className="px-4 py-3 font-bold">{c.name}</td>
                      <td className="px-4 py-3">{c.phone}</td>
                      <td className="px-4 py-3">{c.district}</td>
                      <td className="px-4 py-3 font-bold">{c.orders}</td>
                      <td className="px-4 py-3 font-bold text-[#f48721]">{formatBDT(c.totalSpent)}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(c.firstOrder).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(c.lastOrder).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'products' && (
            <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-[#64748b]">
                  <tr>
                    <th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Units</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Revenue</th><th className="px-4 py-3">Gross profit</th><th className="px-4 py-3">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.products || []).map((p: any) => (
                    <tr key={p.slug || p.title}>
                      <td className="px-4 py-3 font-bold">{p.title}</td>
                      <td className="px-4 py-3">{p.category}</td>
                      <td className="px-4 py-3 font-bold">{p.units}</td>
                      <td className="px-4 py-3">{p.orders}</td>
                      <td className="px-4 py-3 font-bold">{formatBDT(p.revenue)}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600">{formatBDT(p.grossProfit)}</td>
                      <td className="px-4 py-3">{p.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
