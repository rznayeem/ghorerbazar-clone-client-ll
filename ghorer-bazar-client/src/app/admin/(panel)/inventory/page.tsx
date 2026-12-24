'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

export default function AdminInventoryPage() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [summary, setSummary] = useState({ total: 0, inStock: 0, lowStock: 0, outOfStock: 0 });
  const [items, setItems] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [draftStock, setDraftStock] = useState<Record<string, number>>({});

  const load = async (f = filter, s = search) => {
    const sp = new URLSearchParams({ filter: f });
    if (s.trim()) sp.set('search', s.trim());
    const res = await clientApi<any>(`/products/inventory/list?${sp.toString()}`);
    if (res.success && res.data) {
      setSummary(res.data.summary);
      setItems(res.data.items || []);
      setLogs(res.data.recentLogs || []);
      const map: Record<string, number> = {};
      (res.data.items || []).forEach((p: any) => (map[p._id] = p.stock));
      setDraftStock(map);
    }
  };

  useEffect(() => { void load(); }, []);

  const handleAdjust = async (id: string) => {
    const res = await clientApi(`/products/inventory/${id}/adjust`, {
      method: 'PATCH',
      body: JSON.stringify({ stock: draftStock[id] }),
    });
    if (res.success) {
      toast.success('Stock updated & logged');
      await load();
    } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Inventory Management</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { k: 'all', label: 'All Products', val: summary.total },
          { k: 'in_stock', label: 'In Stock', val: summary.inStock },
          { k: 'low_stock', label: 'Low Stock (≤10)', val: summary.lowStock },
          { k: 'out_of_stock', label: 'Out of Stock', val: summary.outOfStock },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => { setFilter(t.k); void load(t.k, search); }}
            className={`text-left p-4 rounded-xl border transition-all ${filter === t.k ? 'border-[#f48721] bg-orange-50/70' : 'border-[#e7eaf0] bg-white'}`}
          >
            <p className="text-xs text-[#64748b] font-semibold">{t.label}</p>
            <p className="text-2xl font-extrabold text-[#0f172a] mt-1">{t.val}</p>
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void load(filter, search); }} className="flex gap-2 max-w-md">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product or SKU..." className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#041f1e] text-white text-xs font-bold">Search</button>
      </form>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Adjust stock</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-bold flex items-center gap-2.5">
                  <img src={p.image} alt={p.title} className="w-9 h-9 rounded object-cover border" />
                  <span>{p.title}</span>
                </td>
                <td className="px-4 py-3">{p.categoryName || p.categorySlug}</td>
                <td className="px-4 py-3"><span className={`font-extrabold ${p.stock <= 0 ? 'text-red-600' : p.stock <= 10 ? 'text-amber-600' : 'text-emerald-700'}`}>{p.stock}</span></td>
                <td className="px-4 py-3 font-semibold">{formatBDT(p.price)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={draftStock[p._id] ?? p.stock}
                      onChange={(e) => setDraftStock({ ...draftStock, [p._id]: Number(e.target.value) })}
                      className="w-24 border border-slate-300 rounded px-2.5 py-1.5"
                    />
                    <button type="button" onClick={() => handleAdjust(p._id)} className="px-3 py-1.5 rounded bg-[#f48721] text-white font-bold">
                      Update
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {logs.length > 0 && (
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3">
          <h2 className="font-bold text-sm text-[#0f172a]">Recent Stock Movement Audit Trail</h2>
          <div className="space-y-1.5 text-xs">
            {logs.slice(0, 12).map((l) => (
              <div key={l._id} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                <span><strong>{l.productTitle}</strong> ({l.reason}) — {l.previousStock} → <strong>{l.newStock}</strong></span>
                <span className="text-slate-400">{l.updatedBy} · {new Date(l.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
