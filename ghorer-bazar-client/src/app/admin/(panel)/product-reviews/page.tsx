'use client';

import React, { useEffect, useState } from 'react';
import { Check, Edit2, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminProductReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [settings, setSettings] = useState({ reviewsEnabled: true, reviewsAutoApprove: true });
  const [editing, setEditing] = useState<any | null>(null);

  const load = async () => {
    const [rRes, sRes] = await Promise.all([
      clientApi<any[]>('/reviews'),
      clientApi<Record<string, any>>('/settings'),
    ]);
    if (rRes.success) setReviews(rRes.data || []);
    if (sRes.success && sRes.data?.shop) {
      setSettings({
        reviewsEnabled: sRes.data.shop.reviewsEnabled !== false,
        reviewsAutoApprove: sRes.data.shop.reviewsAutoApprove !== false,
      });
    }
  };
  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0f172a]">Product Reviews</h1>

      {/* Review Settings Bar */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" checked={settings.reviewsEnabled} onChange={(e) => setSettings({ ...settings, reviewsEnabled: e.target.checked })} className="accent-[#f48721]" />
            <span>Enable Product Reviews on Storefront</span>
          </label>
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" checked={settings.reviewsAutoApprove} onChange={(e) => setSettings({ ...settings, reviewsAutoApprove: e.target.checked })} className="accent-[#f48721]" />
            <span>Auto-approve new reviews</span>
          </label>
        </div>
        <button
          type="button"
          onClick={async () => {
            await clientApi('/settings/shop', { method: 'PUT', body: JSON.stringify(settings) });
            toast.success('Review settings saved');
          }}
          className="px-4 py-2 rounded-lg bg-[#f48721] text-white font-bold"
        >
          Save settings
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Reviewer</th><th className="px-4 py-3">Rating</th><th className="px-4 py-3">Review</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reviews.map((r) => (
              <tr key={r._id}>
                <td className="px-4 py-3 font-bold">{r.productTitle || r.productSlug}</td>
                <td className="px-4 py-3">{r.authorName}</td>
                <td className="px-4 py-3 text-[#f48721] font-bold flex items-center gap-0.5">{r.rating} <Star className="w-3.5 h-3.5 fill-current" /></td>
                <td className="px-4 py-3 max-w-xs truncate">{r.title ? `${r.title} — ` : ''}{r.comment}</td>
                <td className="px-4 py-3 text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : r.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{r.status}</span></td>
                <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                  {r.status !== 'approved' && (
                    <button type="button" onClick={async () => { await clientApi(`/reviews/${r._id}`, { method: 'PUT', body: JSON.stringify({ status: 'approved' }) }); toast.success('Approved'); await load(); }} className="p-1.5 rounded bg-emerald-50 text-emerald-700" title="Approve"><Check className="w-3.5 h-3.5" /></button>
                  )}
                  <button type="button" onClick={() => setEditing(r)} className="p-1.5 rounded bg-slate-100"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { await clientApi(`/reviews/${r._id}`, { method: 'DELETE' }); toast.success('Deleted'); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await clientApi(`/reviews/${editing._id}`, {
                method: 'PUT',
                body: JSON.stringify({ authorName: editing.authorName, rating: Number(editing.rating), status: editing.status, title: editing.title, comment: editing.comment }),
              });
              toast.success('Review updated');
              setEditing(null);
              await load();
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs"
          >
            <div className="flex justify-between items-center"><h2 className="font-bold text-base">Edit Review</h2><button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5" /></button></div>
            <input value={editing.authorName} onChange={(e) => setEditing({ ...editing, authorName: e.target.value })} placeholder="Author Name" className="w-full border rounded-lg px-3 py-2" />
            <div className="grid grid-cols-2 gap-3">
              <select value={editing.rating} onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })} className="border rounded-lg px-3 py-2 bg-white">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}</select>
              <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className="border rounded-lg px-3 py-2 bg-white"><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option></select>
            </div>
            <input value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Title" className="w-full border rounded-lg px-3 py-2" />
            <textarea rows={3} value={editing.comment} onChange={(e) => setEditing({ ...editing, comment: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#f48721] text-white font-bold">Save</button>
          </form>
        </div>
      )}
    </div>
  );
}
