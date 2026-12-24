'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Save } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminProfilePage() {
  const { user, fetchMe } = useAuthStore();
  const [profile, setProfile] = useState({ fullName: '', email: '', phone: '' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' });

  useEffect(() => {
    fetchMe().then((u) => {
      if (u) setProfile({ fullName: u.fullName || '', email: u.email || '', phone: u.phone || '' });
    });
  }, [fetchMe]);

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">My Profile</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await clientApi('/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) });
            if (res.success) { toast.success('Profile updated'); await fetchMe(); }
            else toast.error(res.message);
          }}
          className="bg-white border border-[#e7eaf0] rounded-2xl p-6 space-y-4 text-xs"
        >
          <h2 className="font-bold text-sm">Profile Details ({user?.role?.toUpperCase()})</h2>
          <div><label className="block font-bold mb-1">Full Name</label><input required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block font-bold mb-1">Email</label><input required type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block font-bold mb-1">Phone</label><input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#f48721] text-white font-bold"><Save className="w-4 h-4" />Save changes</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (pwd.newPassword !== pwd.confirm) { toast.error('Passwords do not match'); return; }
            const res = await clientApi('/auth/change-password', { method: 'PATCH', body: JSON.stringify({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword }) });
            if (res.success) { toast.success('Password updated'); setPwd({ currentPassword: '', newPassword: '', confirm: '' }); }
            else toast.error(res.message);
          }}
          className="bg-white border border-[#e7eaf0] rounded-2xl p-6 space-y-4 text-xs"
        >
          <h2 className="font-bold text-sm">Change Password</h2>
          <div><label className="block font-bold mb-1">Current Password</label><input required type="password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block font-bold mb-1">New Password</label><input required type="password" minLength={6} value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block font-bold mb-1">Confirm New Password</label><input required type="password" minLength={6} value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#041f1e] text-white font-bold"><KeyRound className="w-4 h-4" />Update password</button>
        </form>
      </div>
    </div>
  );
}
