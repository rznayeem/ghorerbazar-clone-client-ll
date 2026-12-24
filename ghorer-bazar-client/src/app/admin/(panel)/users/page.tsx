'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const EMPTY = { _id: '', fullName: '', email: '', password: '', avatarUrl: '', role: 'staff', isActive: true };

export default function AdminUsersPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    const sp = new URLSearchParams();
    if (search.trim()) sp.set('search', search.trim());
    if (roleFilter !== 'all') sp.set('role', roleFilter);
    if (statusFilter !== 'all') sp.set('status', statusFilter);
    const [uRes, rRes] = await Promise.all([
      clientApi<any[]>(`/users/admin/staff?${sp.toString()}`),
      clientApi<any[]>('/users/admin/roles'),
    ]);
    if (uRes.success) setStaff(uRes.data || []);
    if (rRes.success) setRoles(rRes.data || []);
  };
  useEffect(() => { void load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = { fullName: form.fullName, email: form.email, avatarUrl: form.avatarUrl, role: form.role, roles: [form.role], isActive: form.isActive };
    if (form.password) payload.password = form.password;
    const res = form._id
      ? await clientApi(`/users/admin/staff/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await clientApi('/users/admin/staff', { method: 'POST', body: JSON.stringify(payload) });
    if (res.success) {
      toast.success(form._id ? 'Staff updated' : 'Staff account created');
      setForm(EMPTY);
      await load();
    } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Users &amp; Roles (RBAC)</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4"><p className="text-xs text-slate-500">Staff accounts</p><p className="text-2xl font-extrabold mt-1">{staff.length}</p></div>
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4"><p className="text-xs text-slate-500">Active</p><p className="text-2xl font-extrabold text-emerald-600 mt-1">{staff.filter((s) => s.isActive).length}</p></div>
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4"><p className="text-xs text-slate-500">Administrators</p><p className="text-2xl font-extrabold text-[#f48721] mt-1">{staff.filter((s) => s.role === 'admin').length}</p></div>
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-4"><p className="text-xs text-slate-500">Roles available</p><p className="text-2xl font-extrabold mt-1">{roles.length}</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-4 bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs">
          <h2 className="font-bold text-sm">{form._id ? 'Edit Staff Account' : 'Add Staff Account'}</h2>
          <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input type="password" required={!form._id} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={form._id ? 'New Password (leave blank to keep)' : 'Password *'} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
            <option value="admin">Admin</option><option value="manager">Manager</option><option value="staff">Staff</option>
          </select>
          <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active account</label>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2.5 rounded-lg bg-[#f48721] text-white font-bold flex items-center justify-center gap-1"><Plus className="w-4 h-4" />Save changes</button>
            {form._id && <button type="button" onClick={() => setForm(EMPTY)} className="px-3 py-2 rounded-lg border font-bold">Cancel</button>}
          </div>
        </form>

        <div className="lg:col-span-8 space-y-4">
          <form onSubmit={(e) => { e.preventDefault(); void load(); }} className="bg-white border border-[#e7eaf0] rounded-xl p-3 flex flex-wrap gap-2 text-xs">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search staff..." className="flex-1 border rounded-lg px-3 py-1.5" />
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border rounded-lg px-2.5 py-1.5 bg-white"><option value="all">All roles</option><option value="admin">Admin</option><option value="manager">Manager</option><option value="staff">Staff</option></select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded-lg px-2.5 py-1.5 bg-white"><option value="all">All status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
            <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#041f1e] text-white font-bold">Filter</button>
          </form>

          <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-[#64748b] uppercase">
                <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Last login</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3"><p className="font-bold">{u.fullName}</p><p className="text-slate-500">{u.email}</p></td>
                    <td className="px-4 py-3 uppercase font-bold text-[#f48721]">{u.role}</td>
                    <td className="px-4 py-3 font-bold">{u.isActive ? <span className="text-emerald-600">Active</span> : 'Inactive'}</td>
                    <td className="px-4 py-3 text-slate-500">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}</td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button type="button" onClick={() => setForm({ _id: u._id, fullName: u.fullName, email: u.email, password: '', avatarUrl: u.avatarUrl || '', role: u.role, isActive: u.isActive })} className="p-1.5 rounded bg-slate-100"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={async () => { const res = await clientApi(`/users/admin/staff/${u._id}`, { method: 'DELETE' }); if (res.success) { toast.success('Deleted'); await load(); } else toast.error(res.message); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Role Permissions Reference Matrix */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <div className="px-5 py-3.5 border-b font-bold text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#f48721]" />Role Permissions Matrix</div>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase"><tr><th className="px-4 py-3">Role</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Permissions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {roles.map((r) => (
              <tr key={r.role}>
                <td className="px-4 py-3 font-bold">{r.label}</td>
                <td className="px-4 py-3 text-slate-600">{r.description}</td>
                <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{(r.permissions || []).map((p: string) => <span key={p} className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px]">{p}</span>)}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
