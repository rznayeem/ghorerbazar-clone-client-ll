'use client';

import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [purgeDays, setPurgeDays] = useState(30);

  const load = async () => {
    const sp = new URLSearchParams();
    if (search.trim()) sp.set('search', search.trim());
    if (channel !== 'all') sp.set('channel', channel);
    if (severity !== 'all') sp.set('severity', severity);
    if (from) sp.set('from', from);
    if (to) sp.set('to', to);
    const res = await clientApi<any[]>(`/settings/logs/list?${sp.toString()}`);
    if (res.success) setLogs(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Activity &amp; System Logs</h1>
          <p className="text-xs text-[#64748b]">Real-time audit trail of admin logins, orders, inventory edits, and settings updates</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <select value={purgeDays} onChange={(e) => setPurgeDays(Number(e.target.value))} className="border rounded-lg px-2.5 py-2 bg-white">
            <option value={7}>Older than 7 days</option><option value={30}>Older than 30 days</option><option value={90}>Older than 90 days</option>
          </select>
          <button type="button" onClick={async () => { const res = await clientApi('/settings/logs/purge', { method: 'POST', body: JSON.stringify({ days: purgeDays }) }); if (res.success) { toast.success(res.message); await load(); } }} className="px-3 py-2 rounded-lg border font-bold">Purge</button>
          <button type="button" onClick={async () => { if (!confirm('Clear all logs?')) return; await clientApi('/settings/logs/clear', { method: 'DELETE' }); toast.success('Logs cleared'); await load(); }} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-red-600 text-white font-bold"><Trash2 className="w-3.5 h-3.5" />Clear all logs</button>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void load(); }} className="bg-white border border-[#e7eaf0] rounded-xl p-4 flex flex-wrap gap-2.5 text-xs">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search action, details, user, IP..." className="flex-1 min-w-[180px] border rounded-lg px-3 py-2" />
        <select value={channel} onChange={(e) => setChannel(e.target.value)} className="border rounded-lg px-3 py-2 bg-white">
          <option value="all">All channels</option>{['auth', 'orders', 'products', 'inventory', 'customers', 'cms', 'settings', 'integrations', 'system'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="border rounded-lg px-3 py-2 bg-white">
          <option value="all">All severity</option><option value="info">Info</option><option value="warning">Warning</option><option value="error">Error</option>
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded-lg px-2.5 py-2" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border rounded-lg px-2.5 py-2" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#f48721] text-white font-bold">Apply filters</button>
      </form>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Channel</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Details</th><th className="px-4 py-3">User</th><th className="px-4 py-3">IP</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${l.severity === 'warning' ? 'bg-amber-50 text-amber-700' : l.severity === 'error' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'}`}>{l.channel}</span></td>
                <td className="px-4 py-3 font-mono font-bold text-[#0f172a]">{l.action}</td>
                <td className="px-4 py-3 text-slate-700">{l.details}</td>
                <td className="px-4 py-3">{l.userName}</td>
                <td className="px-4 py-3 font-mono text-slate-500">{l.ipAddress}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
