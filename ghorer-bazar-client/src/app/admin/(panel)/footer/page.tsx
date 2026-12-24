'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminFooterPage() {
  const [form, setForm] = useState<Record<string, string>>({
    footerText: '',
    copyright: '',
    phone: '',
    phone2: '',
    whatsapp: '',
    email: '',
    address: '',
    facebook: '',
    messenger: '',
    instagram: '',
    youtube: '',
    tiktok: '',
    twitter: '',
    linkedin: '',
    googlePlay: '',
    appStore: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    clientApi<Record<string, any>>('/settings').then((res) => {
      if (res.success && res.data?.footer) setForm((prev) => ({ ...prev, ...res.data!.footer }));
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await clientApi('/settings/footer', { method: 'PUT', body: JSON.stringify(form) });
    setSaving(false);
    if (res.success) toast.success('Footer & contact settings saved & storefront revalidated!');
    else toast.error(res.message);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Footer &amp; Contact</h1>
          <p className="text-xs text-[#64748b]">Configure storefront footer description, hotline, social profiles, and app download links</p>
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#f48721] text-white text-xs font-bold">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>

      <div className="bg-white border border-[#e7eaf0] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="sm:col-span-2">
          <label className="block font-bold mb-1">Footer About Text</label>
          <textarea rows={3} value={form.footerText} onChange={(e) => setForm({ ...form, footerText: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
        </div>
        {[
          ['copyright', 'Copyright Text'],
          ['phone', 'Primary Phone / Hotline'],
          ['phone2', 'Secondary Phone'],
          ['whatsapp', 'WhatsApp Number'],
          ['email', 'Support Email'],
          ['address', 'Store Address'],
          ['facebook', 'Facebook URL'],
          ['messenger', 'Messenger URL'],
          ['instagram', 'Instagram URL'],
          ['youtube', 'YouTube URL'],
          ['tiktok', 'TikTok URL'],
          ['twitter', 'Twitter / X URL'],
          ['linkedin', 'LinkedIn URL'],
          ['googlePlay', 'Google Play App URL'],
          ['appStore', 'Apple App Store URL'],
        ].map(([k, label]) => (
          <div key={k}>
            <label className="block font-bold mb-1">{label}</label>
            <input value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          </div>
        ))}
      </div>
    </form>
  );
}
