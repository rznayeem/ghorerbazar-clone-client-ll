'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const EMPTY = {
  _id: '',
  title: '',
  body: '',
  imageUrl: '',
  buttonText: 'Shop Now',
  buttonLink: '/collections/offer-zone',
  delaySeconds: 3,
  autoCloseSeconds: 0,
  frequency: 'once_per_session',
  targetPages: ['home'],
  targetDevices: 'all',
  startsAt: '',
  endsAt: '',
  sortOrder: 1,
  isActive: true,
};

export default function AdminPopupAdsPage() {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    const res = await clientApi<any[]>('/cms/popup-ads');
    if (res.success) setList(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  const togglePage = (p: string) => {
    setForm((prev) => ({
      ...prev,
      targetPages: prev.targetPages.includes(p) ? prev.targetPages.filter((x) => x !== p) : [...prev.targetPages, p],
    }));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Popup Ads</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const payload: any = { ...form, startsAt: form.startsAt || null, endsAt: form.endsAt || null };
            delete payload._id;
            const res = form._id
              ? await clientApi(`/cms/popup-ads/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
              : await clientApi('/cms/popup-ads', { method: 'POST', body: JSON.stringify(payload) });
            if (res.success) { toast.success('Popup saved'); setForm(EMPTY); await load(); }
          }}
          className="lg:col-span-5 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-bold text-sm">{form._id ? 'Edit Popup Ad' : 'Create Popup Ad'}</h2>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Popup Title *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <textarea rows={2} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Body copy" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="Image URL" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          <div className="grid grid-cols-2 gap-2.5">
            <input value={form.buttonText} onChange={(e) => setForm({ ...form, buttonText: e.target.value })} placeholder="Button Text" className="border border-slate-300 rounded-lg px-3 py-2" />
            <input value={form.buttonLink} onChange={(e) => setForm({ ...form, buttonLink: e.target.value })} placeholder="Button Link" className="border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div><label className="block font-bold mb-1">Delay (sec)</label><input type="number" value={form.delaySeconds} onChange={(e) => setForm({ ...form, delaySeconds: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            <div><label className="block font-bold mb-1">Auto-close (sec)</label><input type="number" value={form.autoCloseSeconds} onChange={(e) => setForm({ ...form, autoCloseSeconds: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
              <option value="once_per_session">Once per session</option><option value="once_per_day">Once per day</option><option value="always">Always</option>
            </select>
            <select value={form.targetDevices} onChange={(e) => setForm({ ...form, targetDevices: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
              <option value="all">All devices</option><option value="desktop">Desktop only</option><option value="mobile">Mobile only</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-3">
            {['home', 'collections', 'products', 'checkout'].map((p) => (
              <label key={p} className="flex items-center gap-1 capitalize"><input type="checkbox" checked={form.targetPages.includes(p)} onChange={() => togglePage(p)} /> {p}</label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div><label className="block font-bold mb-1">Starts at</label><input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2 py-1.5" /></div>
            <div><label className="block font-bold mb-1">Ends at</label><input type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2 py-1.5" /></div>
          </div>
          <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active on Storefront</label>
          <button type="submit" className="w-full py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1"><Plus className="w-4 h-4" />Save Popup</button>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Pages</th><th className="px-4 py-3">Devices</th><th className="px-4 py-3">Timing</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-bold">{p.title}</td>
                  <td className="px-4 py-3">{(p.targetPages || []).join(', ')}</td>
                  <td className="px-4 py-3 capitalize">{p.targetDevices}</td>
                  <td className="px-4 py-3">{p.delaySeconds}s / {p.frequency}</td>
                  <td className="px-4 py-3 font-bold">{p.isActive ? <span className="text-emerald-600">Active</span> : <span className="text-slate-400">Off</span>}</td>
                  <td className="px-4 py-3 text-right space-x-1">
                    <button type="button" onClick={() => setForm({ _id: p._id, title: p.title, body: p.body || '', imageUrl: p.imageUrl || '', buttonText: p.buttonText || '', buttonLink: p.buttonLink || '', delaySeconds: p.delaySeconds || 3, autoCloseSeconds: p.autoCloseSeconds || 0, frequency: p.frequency || 'once_per_session', targetPages: p.targetPages || ['home'], targetDevices: p.targetDevices || 'all', startsAt: p.startsAt ? new Date(p.startsAt).toISOString().slice(0, 16) : '', endsAt: p.endsAt ? new Date(p.endsAt).toISOString().slice(0, 16) : '', sortOrder: p.sortOrder || 1, isActive: Boolean(p.isActive) })} className="p-1.5 rounded bg-slate-100"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { await clientApi(`/cms/popup-ads/${p._id}`, { method: 'DELETE' }); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
