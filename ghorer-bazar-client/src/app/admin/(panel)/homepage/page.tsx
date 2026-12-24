'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminHomepagePage() {
  const [sections, setSections] = useState<any[]>([]);
  const [newType, setNewType] = useState('product_slider');
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('offer-zone');

  const load = async () => {
    const res = await clientApi<any[]>('/cms/homepage');
    if (res.success) setSections(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[idx], next[target]] = [next[target], next[idx]];
    setSections(next);
  };

  const saveOrder = async () => {
    const res = await clientApi('/cms/homepage/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds: sections.map((s) => s._id) }),
    });
    if (res.success) toast.success('Homepage section order saved & storefront revalidated!');
  };

  const addSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const key = `${newSlug}-${Date.now().toString().slice(-4)}`;
    const res = await clientApi('/cms/homepage', {
      method: 'POST',
      body: JSON.stringify({
        key,
        type: newType,
        title: newTitle.trim(),
        collectionSlug: newSlug,
        viewAllHref: `/collections/${newSlug}`,
        sortOrder: sections.length + 1,
        isActive: true,
      }),
    });
    if (res.success) {
      toast.success('Section added');
      setNewTitle('');
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Homepage Section Manager</h1>
          <p className="text-xs text-[#64748b]">Reorder, toggle visibility, or add new storefront homepage sections live</p>
        </div>
        <button type="button" onClick={saveOrder} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold">
          <Save className="w-4 h-4" /> Save order
        </button>
      </div>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Section</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sections.map((s, idx) => (
              <tr key={s._id}>
                <td className="px-4 py-3 font-bold">{idx + 1}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{s.key}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{s.type}</span></td>
                <td className="px-4 py-3 font-bold text-[#0f172a]">{s.title}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await clientApi(`/cms/homepage/${s._id}`, { method: 'PUT', body: JSON.stringify({ isActive: !s.isActive }) });
                      toast.success('Updated section visibility');
                      await load();
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {s.isActive ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                  <button type="button" onClick={() => move(idx, -1)} className="p-1.5 rounded bg-slate-100"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => move(idx, 1)} className="p-1.5 rounded bg-slate-100"><ArrowDown className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { await clientApi(`/cms/homepage/${s._id}`, { method: 'DELETE' }); toast.success('Removed'); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={addSection} className="bg-white border border-[#e7eaf0] rounded-xl p-5 flex flex-wrap items-end gap-3 text-xs">
        <div>
          <label className="block font-bold mb-1">Type</label>
          <select value={newType} onChange={(e) => setNewType(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
            <option value="product_slider">Product Slider</option>
            <option value="just_for_you">Product Grid</option>
            <option value="banner_grid">Banner Grid</option>
            <option value="combos">Exclusive Combos</option>
          </select>
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="block font-bold mb-1">Section Title</label>
          <input required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Winter Special Gurr" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
        </div>
        <div>
          <label className="block font-bold mb-1">Collection Slug</label>
          <input value={newSlug} onChange={(e) => setNewSlug(e.target.value)} placeholder="gurr" className="border border-slate-300 rounded-lg px-3 py-2" />
        </div>
        <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold">
          <Plus className="w-4 h-4" /> Add section
        </button>
      </form>
    </div>
  );
}
