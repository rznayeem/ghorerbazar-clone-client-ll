'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const EMPTY = {
  _id: '',
  code: '',
  discountType: 'percentage' as 'percentage' | 'fixed',
  discountValue: 10,
  minOrderAmount: 500,
  usageLimit: 100,
  expiresAt: '',
  description: '',
  status: 'active' as 'active' | 'inactive',
};

export default function AdminCouponsPage() {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    const res = await clientApi<any[]>('/coupons');
    if (res.success) setList(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: form.code.toUpperCase().trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minOrderAmount: Number(form.minOrderAmount || 0),
      usageLimit: Number(form.usageLimit || 0),
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      description: form.description,
      status: form.status,
    };
    const res = form._id
      ? await clientApi(`/coupons/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await clientApi('/coupons', { method: 'POST', body: JSON.stringify(payload) });
    if (res.success) {
      toast.success(form._id ? 'Coupon updated' : 'Coupon created');
      setForm(EMPTY);
      await load();
    } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Coupons</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs">
          <h2 className="font-bold text-sm">{form._id ? 'Edit Coupon' : 'Create Coupon'}</h2>
          <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Code (e.g. GHORER10) *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase" />
          <div className="grid grid-cols-2 gap-2.5">
            <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as any })} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (৳)</option>
            </select>
            <input required type="number" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} placeholder="Value" className="border border-slate-300 rounded-lg px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div><label className="block font-bold mb-1">Min. order (৳)</label><input type="number" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            <div><label className="block font-bold mb-1">Usage limit</label><input type="number" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          </div>
          <div><label className="block font-bold mb-1">Expires at</label><input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />Save</button>
            {form._id && <button type="button" onClick={() => setForm(EMPTY)} className="px-3 py-2 rounded-lg border font-bold">Cancel</button>}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Discount</th><th className="px-4 py-3">Min. order</th><th className="px-4 py-3">Usage</th><th className="px-4 py-3">Expires</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((c) => (
                <tr key={c._id}>
                  <td className="px-4 py-3 font-extrabold text-[#f48721]">{c.code}</td>
                  <td className="px-4 py-3 font-bold">{c.discountType === 'percentage' ? `${c.discountValue}%` : `৳${c.discountValue}`}</td>
                  <td className="px-4 py-3">৳{c.minOrderAmount}</td>
                  <td className="px-4 py-3">{c.usedCount} / {c.usageLimit || '∞'}</td>
                  <td className="px-4 py-3 text-slate-500">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never'}</td>
                  <td className="px-4 py-3 uppercase font-bold text-[10px]">{c.status}</td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    <button type="button" onClick={() => setForm({ _id: c._id, code: c.code, discountType: c.discountType, discountValue: c.discountValue, minOrderAmount: c.minOrderAmount, usageLimit: c.usageLimit, expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 16) : '', description: c.description || '', status: c.status })} className="p-1.5 rounded bg-slate-100"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { await clientApi(`/coupons/${c._id}`, { method: 'DELETE' }); toast.success('Deleted'); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
