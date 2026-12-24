'use client';

import React, { useEffect, useState } from 'react';
import { Ban, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminBlockedCustomersPage() {
  const [list, setList] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ phone: '', email: '', ipAddress: '', name: '', reason: '' });

  const load = async (q = search) => {
    const res = await clientApi<any[]>(`/customers/blocked${q ? `?search=${encodeURIComponent(q)}` : ''}`);
    if (res.success) setList(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Blocked Customers</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await clientApi('/customers/blocked', { method: 'POST', body: JSON.stringify(form) });
            if (res.success) {
              toast.success('Added to blocklist');
              setForm({ phone: '', email: '', ipAddress: '', name: '', reason: '' });
              await load();
            } else toast.error(res.message);
          }}
          className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-bold text-sm flex items-center gap-1.5"><Ban className="w-4 h-4 text-red-600" /> Block Customer</h2>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone (01XXXXXXXXX)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Customer Name (optional)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email (optional)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={form.ipAddress} onChange={(e) => setForm({ ...form, ipAddress: e.target.value })} placeholder="IP Address (optional)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for blocking" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <button type="submit" className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold">Block Customer</button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          <form onSubmit={(e) => { e.preventDefault(); void load(); }} className="flex gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search blocked phone, name, IP..." className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#041f1e] text-white text-xs font-bold">Search</button>
          </form>
          <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-[#64748b] uppercase">
                <tr><th className="px-4 py-3">Phone / Identity</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">Blocked By</th><th className="px-4 py-3 text-right">Unblock</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((b) => (
                  <tr key={b._id}>
                    <td className="px-4 py-3 font-bold">{b.phone || b.email || b.ipAddress} {b.name && <span className="block font-normal text-slate-500">{b.name}</span>}</td>
                    <td className="px-4 py-3 text-slate-600">{b.reason}</td>
                    <td className="px-4 py-3 text-slate-500">{b.blockedBy}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={async () => { await clientApi(`/customers/blocked/${b._id}`, { method: 'DELETE' }); toast.success('Unblocked'); await load(); }} className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
