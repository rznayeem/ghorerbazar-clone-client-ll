'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const LOCATIONS = [
  { id: 'mobile', label: 'Mobile drawer' },
  { id: 'header', label: 'Desktop header' },
  { id: 'catnav', label: 'Desktop category bar' },
] as const;

export default function AdminMenusPage() {
  const [location, setLocation] = useState<'mobile' | 'header' | 'catnav'>('catnav');
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({ _id: '', label: '', href: '', isActive: true, childrenText: '' });

  const load = async (loc = location) => {
    const res = await clientApi<any[]>(`/cms/menus?location=${loc}`);
    if (res.success) setItems(res.data || []);
  };
  useEffect(() => { void load(location); }, [location]);

  const move = async (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= items.length) return;
    const next = [...items];
    [next[idx], next[t]] = [next[t], next[idx]];
    setItems(next);
    await clientApi('/cms/menus/reorder', { method: 'POST', body: JSON.stringify({ orderedIds: next.map((i) => i._id) }) });
    toast.success('Menu order updated');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const children = form.childrenText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, href] = line.split('|').map((s) => s.trim());
        return { label, href: href || `/collections/${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` };
      });
    const payload = { location, label: form.label, href: form.href, isActive: form.isActive, children, sortOrder: items.length + 1 };
    const res = form._id
      ? await clientApi(`/cms/menus/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await clientApi('/cms/menus', { method: 'POST', body: JSON.stringify(payload) });
    if (res.success) {
      toast.success('Menu item saved');
      setForm({ _id: '', label: '', href: '', isActive: true, childrenText: '' });
      await load(location);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Menu Manager</h1>

      <div className="flex flex-wrap gap-2">
        {LOCATIONS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLocation(l.id)}
            className={`px-4 py-2 rounded-lg text-xs font-bold ${location === l.id ? 'bg-[#f48721] text-white' : 'bg-white border border-[#e7eaf0] text-slate-700'}`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs">
          <h2 className="font-bold text-sm">{form._id ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
          <input required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Label (e.g. Honey) *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input required value={form.href} onChange={(e) => setForm({ ...form, href: e.target.value })} placeholder="Link (e.g. /collections/honey-2) *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <div>
            <label className="block font-bold mb-1">Submenu links (one per line: Label | /href)</label>
            <textarea rows={4} value={form.childrenText} onChange={(e) => setForm({ ...form, childrenText: e.target.value })} placeholder={'Sundarban Honey | /collections/sundarban-honey\nSidr Honey | /collections/sidr-honey'} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono" />
          </div>
          <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />Save</button>
            {form._id && <button type="button" onClick={() => setForm({ _id: '', label: '', href: '', isActive: true, childrenText: '' })} className="px-3 py-2 rounded-lg border font-bold">Cancel</button>}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr><th className="px-4 py-3">Label</th><th className="px-4 py-3">Link</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Reorder</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((m, idx) => (
                <tr key={m._id}>
                  <td className="px-4 py-3 font-bold">
                    {m.label}
                    {m.children?.length > 0 && <span className="ml-1.5 text-[10px] text-slate-400">({m.children.length} sub)</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{m.href}</td>
                  <td className="px-4 py-3 font-bold">{m.isActive ? 'Active' : 'Hidden'}</td>
                  <td className="px-4 py-3 space-x-1">
                    <button type="button" onClick={() => move(idx, -1)} className="p-1 rounded bg-slate-100"><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" onClick={() => move(idx, 1)} className="p-1 rounded bg-slate-100"><ArrowDown className="w-3 h-3" /></button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    <button type="button" onClick={() => setForm({ _id: m._id, label: m.label, href: m.href, isActive: m.isActive, childrenText: (m.children || []).map((c: any) => `${c.label} | ${c.href}`).join('\n') })} className="p-1.5 rounded bg-slate-100"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { await clientApi(`/cms/menus/${m._id}`, { method: 'DELETE' }); await load(location); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
