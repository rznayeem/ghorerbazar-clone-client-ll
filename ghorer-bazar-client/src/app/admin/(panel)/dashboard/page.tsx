'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Clock,
  MonitorSmartphone,
  Package,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

export default function AdminDashboardPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApi('/analytics/dashboard').then((res) => {
      if (res.success) setData(res.data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Loading dashboard metrics...</div>;
  }

  const k = data?.kpis || {};
  const salesSeries = data?.salesLast14Days || [];
  const topProducts = data?.topProducts || [];
  const recentOrders = data?.recentOrders || [];

  const kpiCards = [
    { label: 'Total Revenue', value: formatBDT(k.totalRevenue), sub: `Today: ${formatBDT(k.todayRevenue)}`, icon: Banknote, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Orders', value: k.totalOrders || 0, sub: `${k.pendingOrders || 0} pending · ${k.deliveredOrders || 0} delivered`, icon: ShoppingBag, tone: 'text-[#f48721] bg-orange-50' },
    { label: 'Avg. Order Value', value: formatBDT(k.avgOrderValue), sub: `Today's orders: ${k.todayOrders || 0}`, icon: TrendingUp, tone: 'text-blue-600 bg-blue-50' },
    { label: 'Customers', value: k.totalCustomers || 0, sub: `${k.openIncompleteCheckouts || 0} incomplete checkouts`, icon: Users, tone: 'text-purple-600 bg-purple-50' },
    { label: 'Catalog Products', value: k.totalProducts || 0, sub: `${k.lowStockCount || 0} low stock · ${k.outOfStockCount || 0} out`, icon: Package, tone: 'text-indigo-600 bg-indigo-50' },
    { label: 'Pending Orders', value: k.pendingOrders || 0, sub: 'Awaiting confirmation', icon: Clock, tone: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Welcome Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Welcome back, Store Admin</h1>
          <p className="text-xs text-[#64748b] mt-0.5">
            Live overview of Ghorer Bazar sales, fulfillment, stock health, and storefront activity
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/pos"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white text-xs font-bold"
          >
            <MonitorSmartphone className="w-4 h-4" />
            <span>Open POS</span>
          </Link>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#041f1e] hover:bg-slate-800 text-white text-xs font-bold"
          >
            <Package className="w-4 h-4" />
            <span>Manage Products</span>
          </Link>
          <Link
            href="/admin/fraud-check"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#e7eaf0] hover:border-[#f48721] text-xs font-bold text-[#0f172a]"
          >
            <ShieldAlert className="w-4 h-4 text-[#f48721]" />
            <span>Fraud Checker</span>
          </Link>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-[#e7eaf0] rounded-xl p-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#64748b]">{c.label}</p>
                <p className="text-2xl font-extrabold text-[#0f172a] mt-1">{c.value}</p>
                <p className="text-xs text-[#64748b] mt-1">{c.sub}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${c.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Chart + Top Products (Exact Dashboard Widgets from gorerbazar.themedokan.shop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#0f172a]">Sales — last 14 days</h2>
            <Link href="/admin/reports" className="text-xs font-bold text-[#f48721] hover:underline flex items-center gap-1">
              <span>Full Reports</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesSeries}>
                <defs>
                  <linearGradient id="gbOrange" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f48721" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f48721" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val: any) => formatBDT(Number(val))} />
                <Area type="monotone" dataKey="revenue" stroke="#f48721" strokeWidth={2.5} fill="url(#gbOrange)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 flex flex-col">
          <h2 className="font-bold text-base text-[#0f172a] mb-4">Top products (30 days)</h2>
          <div className="space-y-3 flex-1">
            {topProducts.length === 0 ? (
              <p className="text-xs text-slate-500">No product sales in the last 30 days.</p>
            ) : (
              topProducts.map((p: any, i: number) => (
                <div key={i} className="flex items-center gap-3 pb-3 border-b border-slate-100 last:border-0">
                  <img
                    src={p.image || '/media/company_logo_qJaKf1768887846.png'}
                    alt={p.title}
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#0f172a] truncate">{p.title}</p>
                    <p className="text-[11px] text-[#64748b]">{p.units} units sold</p>
                  </div>
                  <span className="text-xs font-extrabold text-[#f48721] shrink-0">
                    {formatBDT(p.revenue)}
                  </span>
                </div>
              ))
            )}
          </div>
          {(k.lowStockCount > 0 || k.openIncompleteCheckouts > 0) && (
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
              {k.lowStockCount > 0 && (
                <Link href="/admin/inventory" className="flex items-center justify-between text-xs p-2 rounded-lg bg-amber-50 text-amber-800 font-semibold">
                  <span className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> {k.lowStockCount} Low stock products</span>
                  <span>Adjust →</span>
                </Link>
              )}
              {k.openIncompleteCheckouts > 0 && (
                <Link href="/admin/incomplete-checkouts" className="flex items-center justify-between text-xs p-2 rounded-lg bg-orange-50 text-orange-800 font-semibold">
                  <span className="flex items-center gap-1.5"><ShoppingCart className="w-3.5 h-3.5" /> {k.openIncompleteCheckouts} Incomplete checkouts</span>
                  <span>Recover →</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e7eaf0] flex items-center justify-between">
          <h2 className="font-bold text-base text-[#0f172a]">Recent Orders</h2>
          <Link href="/admin/orders" className="text-xs font-bold text-[#f48721] hover:underline">
            View all orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-[#64748b]">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((o: any) => (
                <tr key={o._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-bold text-[#0f172a]">
                    <Link href={`/admin/orders/${o._id}`} className="text-[#f48721] hover:underline">
                      {o.orderId}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-xs text-[#0f172a]">{o.customer?.name}</p>
                    <p className="text-[11px] text-[#64748b]">{o.customer?.phone} · {o.customer?.district}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-[#f48721]">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-bold text-[#0f172a]">{formatBDT(o.financials?.total)}</td>
                  <td className="px-5 py-3 text-xs text-[#64748b]">
                    {new Date(o.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
