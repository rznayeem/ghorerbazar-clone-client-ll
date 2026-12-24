'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import type { Brand } from '@/types';

const EMPTY = { _id: '', name: '', slug: '', description: '', logo: '', sortOrder: 0, status: 'active' as 'active' | 'inactive' };

export default function AdminBrandsPage() {
  const [items, setItems] = useState<Brand[]>([]);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    const res = await clientApi<Brand[]>('/brands');
    if (res.success) setItems(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form };
    delete (payload as any)._id;
    const res = form._id
      ? await clientApi(`/brands/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await clientApi('/brands', { method: 'POST', body: JSON.stringify(payload) });
    if (res.success) {
      toast.success(form._id ? 'Brand updated' : 'Brand created');
      setForm(EMPTY);
      await load();
    } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Brands</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs">
          <h2 className="font-bold text-sm">{form._id ? 'Edit Brand' : 'Add Brand'}</h2>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Brand Name *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Slug (auto)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} placeholder="Logo URL (/media/...)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} placeholder="Sort" className="border border-slate-300 rounded-lg px-3 py-2" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />Save</button>
            {form._id && <button type="button" onClick={() => setForm(EMPTY)} className="px-3 py-2 rounded-lg border font-bold">Cancel</button>}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr><th className="px-4 py-3">Logo</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Products</th><th className="px-4 py-3">Sort</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((b) => (
                <tr key={b._id}>
                  <td className="px-4 py-3"><img src={b.logo || '/media/company_logo_qJaKf1768887846.png'} alt={b.name} className="h-8 w-16 object-contain" /></td>
                  <td className="px-4 py-3 font-bold">{b.name}</td>
                  <td className="px-4 py-3 text-slate-500">{b.slug}</td>
                  <td className="px-4 py-3 font-bold">{b.productCount || 0}</td>
                  <td className="px-4 py-3">{b.sortOrder}</td>
                  <td className="px-4 py-3 uppercase font-bold text-[10px]">{b.status}</td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    <button type="button" onClick={() => setForm({ _id: b._id, name: b.name, slug: b.slug, description: b.description || '', logo: b.logo || '', sortOrder: b.sortOrder, status: b.status })} className="p-1.5 rounded bg-slate-100 hover:bg-[#f48721] hover:text-white"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { await clientApi(`/brands/${b._id}`, { method: 'DELETE' }); toast.success('Deleted'); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
