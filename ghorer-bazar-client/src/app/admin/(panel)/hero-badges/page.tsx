'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminHeroBadgesPage() {
  const [badges, setBadges] = useState<any[]>([]);
  const [form, setForm] = useState({ icon: 'shield-check', text: '' });

  const load = async () => {
    const res = await clientApi<any[]>('/cms/hero-badges');
    if (res.success) setBadges(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  const move = (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= badges.length) return;
    const next = [...badges];
    [next[idx], next[t]] = [next[t], next[idx]];
    setBadges(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Hero Badges</h1>
        <button type="button" onClick={async () => { await clientApi('/cms/hero-badges/reorder', { method: 'POST', body: JSON.stringify({ orderedIds: badges.map((b) => b._id) }) }); toast.success('Badge order saved'); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold"><Save className="w-4 h-4" />Save order</button>
      </div>

      {/* Live Frontend Preview */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl p-4 space-y-2">
        <p className="text-xs font-bold text-slate-500">Frontend preview (enabled badges only)</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {badges.filter((b) => b.isActive).map((b) => (
            <div key={b._id} className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-50 border border-slate-200 text-sm font-bold text-[#041f1e]">
              <ShieldCheck className="w-4 h-4 text-[#f48721]" />
              <span>{b.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Icon</th><th className="px-4 py-3">Text</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {badges.map((b, idx) => (
              <tr key={b._id}>
                <td className="px-4 py-3 font-bold">{idx + 1}</td>
                <td className="px-4 py-3 font-mono">{b.icon}</td>
                <td className="px-4 py-3 font-bold">{b.text}</td>
                <td className="px-4 py-3">
                  <button type="button" onClick={async () => { await clientApi(`/cms/hero-badges/${b._id}`, { method: 'PUT', body: JSON.stringify({ isActive: !b.isActive }) }); await load(); }} className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${b.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{b.isActive ? 'Enabled' : 'Disabled'}</button>
                </td>
                <td className="px-4 py-3 text-right space-x-1">
                  <button type="button" onClick={() => move(idx, -1)} className="p-1.5 rounded bg-slate-100"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => move(idx, 1)} className="p-1.5 rounded bg-slate-100"><ArrowDown className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { await clientApi(`/cms/hero-badges/${b._id}`, { method: 'DELETE' }); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={async (e) => { e.preventDefault(); await clientApi('/cms/hero-badges', { method: 'POST', body: JSON.stringify({ ...form, sortOrder: badges.length + 1, isActive: true }) }); toast.success('Badge added'); setForm({ icon: 'shield-check', text: '' }); await load(); }} className="bg-white border border-[#e7eaf0] rounded-xl p-4 flex flex-wrap gap-3 text-xs">
        <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="shield-check">shield-check</option><option value="truck">truck</option><option value="banknote">banknote</option><option value="rotate-ccw">rotate-ccw</option><option value="package">package</option>
        </select>
        <input required value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="Badge text (e.g. 100% অরিজিনাল)" className="flex-1 border border-slate-300 rounded-lg px-3 py-2" />
        <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold"><Plus className="w-4 h-4" />Add Badge</button>
      </form>
    </div>
  );
}
