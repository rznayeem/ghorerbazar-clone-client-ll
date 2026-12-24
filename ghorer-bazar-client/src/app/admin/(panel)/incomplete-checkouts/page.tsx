'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Eye, RotateCcw, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

export default function AdminIncompleteCheckoutsPage() {
  const [list, setList] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [viewing, setViewing] = useState<any | null>(null);

  const load = async () => {
    const sp = new URLSearchParams();
    if (search.trim()) sp.set('search', search.trim());
    if (status !== 'all') sp.set('status', status);
    if (dateFrom) sp.set('dateFrom', dateFrom);
    if (dateTo) sp.set('dateTo', dateTo);
    const res = await clientApi<any[]>(`/incomplete-checkouts?${sp.toString()}`);
    if (res.success) setList(res.data || []);
  };

  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Incomplete Checkouts</h1>
        <p className="text-xs text-[#64748b]">Recover abandoned checkout sessions and convert them into confirmed orders</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void load(); }} className="bg-white border border-[#e7eaf0] rounded-xl p-4 flex flex-wrap gap-2.5 text-xs">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ID, name or phone" className="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-2" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="all">All status</option>
          <option value="open">Open</option>
          <option value="contacted">Contacted</option>
          <option value="converted">Converted</option>
          <option value="abandoned">Abandoned</option>
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#f48721] text-white font-bold">Filter</button>
      </form>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr>
              <th className="px-4 py-3">Checkout ID</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Products</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Last activity</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((row) => (
              <tr key={row._id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-bold text-[#0f172a]">{row.checkoutId}</td>
                <td className="px-4 py-3">
                  <p className="font-bold">{row.customer?.name || 'Guest'}</p>
                  <p className="text-slate-500">{row.customer?.phone || '—'} · {row.customer?.district || ''}</p>
                </td>
                <td className="px-4 py-3 max-w-[220px] truncate">{(row.items || []).map((i: any) => `${i.title} ×${i.quantity}`).join(', ')}</td>
                <td className="px-4 py-3 font-extrabold text-[#f48721]">{formatBDT(row.total)}</td>
                <td className="px-4 py-3">{row.source}</td>
                <td className="px-4 py-3 text-slate-500">{new Date(row.lastActivityAt).toLocaleString()}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700">{row.status}</span></td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button type="button" onClick={() => setViewing(row)} className="p-1.5 rounded bg-slate-100 hover:bg-slate-200" title="View"><Eye className="w-3.5 h-3.5" /></button>
                  {row.status !== 'converted' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await clientApi(`/incomplete-checkouts/${row._id}/convert`, { method: 'POST' });
                        if (res.success) { toast.success(`Converted to Order ${res.data?.orderId}`); await load(); }
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Convert
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await clientApi(`/incomplete-checkouts/${row._id}`, { method: 'PATCH', body: JSON.stringify({ status: 'open' }) });
                        toast.info('Reopened checkout');
                        await load();
                      }}
                      className="px-2 py-1 rounded border text-slate-600 font-bold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Reopen
                    </button>
                  )}
                  <button type="button" onClick={async () => { await clientApi(`/incomplete-checkouts/${row._id}`, { method: 'DELETE' }); toast.success('Deleted'); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="font-extrabold text-base">Checkout {viewing.checkoutId}</h2>
              <button type="button" onClick={() => setViewing(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="text-xs space-y-1 bg-slate-50 p-3.5 rounded-xl">
              <p><strong>Customer:</strong> {viewing.customer?.name} ({viewing.customer?.phone})</p>
              <p><strong>Address:</strong> {viewing.customer?.address}, {viewing.customer?.district}</p>
              <p><strong>Status:</strong> {viewing.status} {viewing.convertedOrderId && <Link href="/admin/orders" className="text-[#f48721] underline ml-1">({viewing.convertedOrderId})</Link>}</p>
            </div>
            <div className="divide-y text-xs">
              {(viewing.items || []).map((i: any, idx: number) => (
                <div key={idx} className="py-2 flex justify-between">
                  <span>{i.title} × {i.quantity}</span>
                  <strong>{formatBDT(i.unitPrice * i.quantity)}</strong>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-extrabold text-sm pt-2 border-t">
              <span>Estimated Total</span>
              <span className="text-[#f48721]">{formatBDT(viewing.total)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
