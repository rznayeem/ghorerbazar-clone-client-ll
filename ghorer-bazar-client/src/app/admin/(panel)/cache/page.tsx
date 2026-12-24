'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminCachePage() {
  const [stats, setStats] = useState<any[]>([]);
  const [includeLogs, setIncludeLogs] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = async () => {
    const res = await clientApi<any[]>('/settings/cache/stats');
    if (res.success) setStats(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  const handleClear = async () => {
    setClearing(true);
    const res = await clientApi('/settings/cache/clear', {
      method: 'POST',
      body: JSON.stringify({ includeLogs, tag: 'all' }),
    });
    // Also trigger Next.js local /api/revalidate directly from client
    await fetch('/api/revalidate?tag=all', { method: 'POST' }).catch(() => null);
    setClearing(false);
    if (res.success) {
      toast.success('All caches cleared & Next.js ISR tags revalidated!');
      await load();
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Cache &amp; ISR Revalidation</h1>
        <p className="text-xs text-[#64748b]">Inspect Next.js Data Cache, Static Routes, and purge all storefront ISR cache tags on demand</p>
      </div>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">Cache</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Files / Entries</th><th className="px-4 py-3">Size</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {stats.map((s) => (
              <tr key={s.name}>
                <td className="px-4 py-3 font-bold text-[#0f172a]">{s.name}</td>
                <td className="px-4 py-3 font-mono text-slate-500">{s.location}</td>
                <td className="px-4 py-3 font-bold">{s.files}</td>
                <td className="px-4 py-3">{s.sizeKb} KB</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-[#e7eaf0] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <label className="flex items-center gap-2 font-bold text-slate-700">
          <input type="checkbox" checked={includeLogs} onChange={(e) => setIncludeLogs(e.target.checked)} className="accent-[#f48721]" />
          <span>Also clear system activity logs</span>
        </label>
        <button type="button" disabled={clearing} onClick={handleClear} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold">
          <RefreshCw className={`w-4 h-4 ${clearing ? 'animate-spin' : ''}`} />
          <span>{clearing ? 'Clearing...' : 'Clear Cache'}</span>
        </button>
      </div>
    </div>
  );
}
