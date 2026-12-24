'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const EMPTY = { _id: '', icon: 'shield-check', title: '', description: '', sortOrder: 0, isActive: true };

export default function AdminFeaturesPage() {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    const res = await clientApi<any[]>('/cms/features');
    if (res.success) setList(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Store Features (USPs)</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const payload: any = { ...form };
            delete payload._id;
            const res = form._id
              ? await clientApi(`/cms/features/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
              : await clientApi('/cms/features', { method: 'POST', body: JSON.stringify(payload) });
            if (res.success) { toast.success('Feature saved'); setForm(EMPTY); await load(); }
          }}
          className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-bold text-sm">{form._id ? 'Edit Feature' : 'Add Feature'}</h2>
          <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
            <option value="shield-check">shield-check</option><option value="truck">truck</option><option value="banknote">banknote</option><option value="rotate-ccw">rotate-ccw</option><option value="package">package</option>
          </select>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Feature Title *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="border border-slate-300 rounded-lg px-3 py-2" />
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1"><Plus className="w-4 h-4" />Save</button>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr><th className="px-4 py-3">Icon</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Sort</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((f) => (
                <tr key={f._id}>
                  <td className="px-4 py-3 font-mono">{f.icon}</td>
                  <td className="px-4 py-3 font-bold">{f.title}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{f.description}</td>
                  <td className="px-4 py-3">{f.sortOrder}</td>
                  <td className="px-4 py-3 font-bold">{f.isActive ? 'Active' : 'Hidden'}</td>
                  <td className="px-4 py-3 text-right space-x-1">
                    <button type="button" onClick={() => setForm({ _id: f._id, icon: f.icon, title: f.title, description: f.description, sortOrder: f.sortOrder, isActive: f.isActive })} className="p-1.5 rounded bg-slate-100"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { await clientApi(`/cms/features/${f._id}`, { method: 'DELETE' }); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
