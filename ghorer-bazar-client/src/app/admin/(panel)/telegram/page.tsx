'use client';

import React, { useEffect, useState } from 'react';
import { Save, Send } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminTelegramPage() {
  const [form, setForm] = useState({ enabled: false, botToken: '', chatId: '', orderEnabled: true });

  useEffect(() => {
    clientApi<Record<string, any>>('/settings').then((res) => {
      if (res.success && res.data?.telegram) setForm((p) => ({ ...p, ...res.data!.telegram }));
    });
  }, []);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Telegram Notifications</h1>
        <p className="text-xs text-[#64748b]">Receive instant real-time order alerts directly in your Telegram channel or group</p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await clientApi('/settings/telegram', { method: 'PUT', body: JSON.stringify(form) });
          if (res.success) toast.success('Telegram settings saved');
        }}
        className="bg-white border border-[#e7eaf0] rounded-2xl p-6 space-y-4 text-xs"
      >
        <label className="flex items-center gap-2 font-bold text-sm"><input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="accent-[#f48721]" /> Enable Telegram Bot</label>
        <div><label className="block font-bold mb-1">Bot Token</label><input value={form.botToken} onChange={(e) => setForm({ ...form, botToken: e.target.value })} placeholder="123456:ABC-DEF1234..." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
        <div><label className="block font-bold mb-1">Chat / Channel ID</label><input value={form.chatId} onChange={(e) => setForm({ ...form, chatId: e.target.value })} placeholder="-1001234567890" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
        <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.orderEnabled} onChange={(e) => setForm({ ...form, orderEnabled: e.target.checked })} className="accent-[#f48721]" /> Notify on every new order</label>
        <div className="flex flex-wrap gap-3 pt-2">
          <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#f48721] text-white font-bold cursor-pointer"><Save className="w-4 h-4" />Save Settings</button>
          <button
            type="button"
            onClick={async () => {
              if (!form.botToken.trim() || !form.chatId.trim()) {
                toast.error('Enter both your Telegram Bot Token and Chat ID first');
                return;
              }
              const res = await clientApi('/settings/test-action', {
                method: 'POST',
                body: JSON.stringify({ type: 'telegram', target: form.chatId.trim(), config: form }),
              });
              if (res.success) toast.success(res.message || 'Live test notification sent');
              else toast.error(res.message || 'Telegram test failed');
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white font-bold cursor-pointer"
          >
            <Send className="w-4 h-4" /> Send Test Notification
          </button>
        </div>
      </form>
    </div>
  );
}
