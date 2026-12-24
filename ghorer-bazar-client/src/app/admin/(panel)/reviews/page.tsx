'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const EMPTY = { _id: '', name: '', role: 'Customer', quote: '', avatar: '', rating: 5, sortOrder: 0, isActive: true };

export default function AdminReviewsSlidesPage() {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    const res = await clientApi<any[]>('/cms/testimonials');
    if (res.success) setList(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Reviews / Testimonial Slides</h1>
        <button type="button" onClick={async () => { await clientApi('/cms/testimonials/reorder', { method: 'POST', body: JSON.stringify({ orderedIds: list.map((x) => x._id) }) }); toast.success('Order saved'); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold"><Save className="w-4 h-4" />Save order</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const payload = { ...form };
            delete (payload as any)._id;
            const res = form._id
              ? await clientApi(`/cms/testimonials/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
              : await clientApi('/cms/testimonials', { method: 'POST', body: JSON.stringify(payload) });
            if (res.success) { toast.success('Saved'); setForm(EMPTY); await load(); }
          }}
          className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-bold text-sm">{form._id ? 'Edit Testimonial' : 'Add Testimonial'}</h2>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Customer Name *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Profession / Role" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <textarea required rows={3} value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} placeholder="Customer quote (Bangla or English) *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })} placeholder="Avatar / Slide Image URL" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} placeholder="Sort" className="border border-slate-300 rounded-lg px-3 py-2" />
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1"><Plus className="w-4 h-4" />Save</button>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr><th className="px-4 py-3">Slide / Reviewer</th><th className="px-4 py-3">Quote</th><th className="px-4 py-3">Sort</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((t) => (
                <tr key={t._id}>
                  <td className="px-4 py-3 flex items-center gap-2.5">
                    {t.avatar && <img src={t.avatar} alt={t.name} className="w-9 h-9 rounded-full object-cover border" />}
                    <div><p className="font-bold">{t.name}</p><p className="text-[11px] text-slate-500">{t.role}</p></div>
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">{t.quote}</td>
                  <td className="px-4 py-3">{t.sortOrder}</td>
                  <td className="px-4 py-3 font-bold">{t.isActive ? 'Active' : 'Hidden'}</td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" onClick={() => setForm({ _id: t._id, name: t.name, role: t.role, quote: t.quote, avatar: t.avatar || '', rating: t.rating || 5, sortOrder: t.sortOrder || 0, isActive: t.isActive })} className="p-1.5 rounded bg-slate-100"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { await clientApi(`/cms/testimonials/${t._id}`, { method: 'DELETE' }); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
