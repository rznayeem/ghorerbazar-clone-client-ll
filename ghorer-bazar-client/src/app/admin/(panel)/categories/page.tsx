'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import type { Category } from '@/types';

const EMPTY = {
  _id: '',
  name: '',
  slug: '',
  description: '',
  image: '',
  sortOrder: 0,
  homeSortOrder: 0,
  homeVisible: true,
  status: 'active' as 'active' | 'inactive',
};

export default function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await clientApi<Category[]>('/categories');
    if (res.success) setItems(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form };
    delete (payload as any)._id;
    const res = form._id
      ? await clientApi(`/categories/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await clientApi('/categories', { method: 'POST', body: JSON.stringify(payload) });
    setSaving(false);
    if (res.success) {
      toast.success(form._id ? 'Category updated' : 'Category created');
      setForm(EMPTY);
      await load();
    } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Categories</h1>
        <p className="text-xs text-[#64748b]">Manage product categories, homepage visibility, and sort ordering</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3.5 text-xs">
          <h2 className="font-bold text-sm text-[#0f172a]">{form._id ? 'Edit Category' : 'Add Category'}</h2>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Category Name *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Slug (auto)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Image URL (/media/...)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-bold mb-1">Sort Order</label><input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            <div><label className="block font-bold mb-1">Home Sort</label><input type="number" value={form.homeSortOrder} onChange={(e) => setForm({ ...form, homeSortOrder: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          </div>
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" checked={form.homeVisible} onChange={(e) => setForm({ ...form, homeVisible: e.target.checked })} className="accent-[#f48721]" />
            <span>Show on Homepage</span>
          </label>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
            {form._id && <button type="button" onClick={() => setForm(EMPTY)} className="px-3 py-2 rounded-lg border border-slate-300 font-bold">Cancel</button>}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr>
                <th className="px-4 py-3">Name</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Products</th><th className="px-4 py-3">Sort</th><th className="px-4 py-3">Homepage</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-[#0f172a] flex items-center gap-2">
                    {c.image && <img src={c.image} alt={c.name} className="w-7 h-7 rounded-full object-cover border" />}
                    <span>{c.name}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{c.slug}</td>
                  <td className="px-4 py-3 font-bold">{c.productCount || 0}</td>
                  <td className="px-4 py-3">{c.sortOrder}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await clientApi(`/categories/${c._id}`, { method: 'PUT', body: JSON.stringify({ homeVisible: !c.homeVisible }) });
                        toast.success('Updated homepage visibility');
                        await load();
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.homeVisible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                    >
                      {c.homeVisible ? 'Shown' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-4 py-3 uppercase font-bold text-[10px]">{c.status}</td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" onClick={() => setForm({ _id: c._id, name: c.name, slug: c.slug, description: c.description || '', image: c.image || '', sortOrder: c.sortOrder, homeSortOrder: c.homeSortOrder, homeVisible: c.homeVisible, status: c.status })} className="p-1.5 rounded bg-slate-100 hover:bg-[#f48721] hover:text-white"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { if (!confirm(`Delete ${c.name}?`)) return; await clientApi(`/categories/${c._id}?reassignNull=true`, { method: 'DELETE' }); toast.success('Deleted'); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>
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
