'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Edit2, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const EMPTY = { _id: '', title: '', slug: '', content: '', sortOrder: 0, showInFooter: true, footerGroup: 'information', status: 'published' as 'published' | 'draft' };

export default function AdminPagesPage() {
  const [list, setList] = useState<any[]>([]);
  const [editing, setEditing] = useState<typeof EMPTY | null>(null);

  const load = async () => {
    const res = await clientApi<any[]>('/cms/pages');
    if (res.success) setList(res.data || []);
  };
  useEffect(() => { void load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">CMS Pages</h1>
          <p className="text-xs text-[#64748b]">All {list.length} policy, support &amp; information pages (About Us, Privacy, Refund, Terms, Contact, etc.)</p>
        </div>
        <button type="button" onClick={() => setEditing(EMPTY)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold">
          <Plus className="w-4 h-4" /> New Page
        </button>
      </div>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Footer</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((p) => (
              <tr key={p._id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-bold text-[#0f172a]">{p.title}</td>
                <td className="px-4 py-3 font-mono text-slate-500">/page/{p.slug}</td>
                <td className="px-4 py-3">{p.showInFooter ? <span className="capitalize text-emerald-700 font-semibold">{p.footerGroup}</span> : 'Hidden'}</td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{p.status}</span></td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <Link href={`/page/${p.slug}`} target="_blank" className="inline-flex p-1.5 rounded bg-slate-100 hover:bg-[#041f1e] hover:text-white"><ExternalLink className="w-3.5 h-3.5" /></Link>
                  <button type="button" onClick={() => setEditing({ _id: p._id, title: p.title, slug: p.slug, content: p.content || '', sortOrder: p.sortOrder || 0, showInFooter: Boolean(p.showInFooter), footerGroup: p.footerGroup || 'information', status: p.status || 'published' })} className="p-1.5 rounded bg-slate-100 hover:bg-[#f48721] hover:text-white"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { if (!confirm(`Delete "${p.title}"?`)) return; await clientApi(`/cms/pages/${p._id}`, { method: 'DELETE' }); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
              const payload: any = { ...editing };
              delete payload._id;
              const res = editing._id
                ? await clientApi(`/cms/pages/${editing._id}`, { method: 'PUT', body: JSON.stringify(payload) })
                : await clientApi('/cms/pages', { method: 'POST', body: JSON.stringify(payload) });
              if (res.success) { toast.success('Page saved & storefront revalidated'); setEditing(null); await load(); }
              else toast.error(res.message);
            }}
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs"
          >
            <div className="flex justify-between items-center border-b pb-3"><h2 className="font-extrabold text-base">{editing._id ? 'Edit Page' : 'Create Page'}</h2><button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5" /></button></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-bold mb-1">Title *</label><input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
              <div><label className="block font-bold mb-1">Slug *</label><input required value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
            </div>
            <div>
              <label className="block font-bold mb-1">HTML / Rich Content</label>
              <textarea rows={12} value={editing.content} onChange={(e) => setEditing({ ...editing, content: e.target.value })} className="w-full border rounded-lg px-3 py-2 font-mono text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-3 items-center">
              <select value={editing.footerGroup} onChange={(e) => setEditing({ ...editing, footerGroup: e.target.value })} className="border rounded-lg px-3 py-2 bg-white">
                <option value="information">Footer: Information</option><option value="support">Footer: Support</option><option value="policy">Footer: Consumer Policy</option><option value="none">None</option>
              </select>
              <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as any })} className="border rounded-lg px-3 py-2 bg-white">
                <option value="published">Published</option><option value="draft">Draft</option>
              </select>
              <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={editing.showInFooter} onChange={(e) => setEditing({ ...editing, showInFooter: e.target.checked })} /> Show in footer</label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border font-bold">Cancel</button>
              <button type="submit" className="px-6 py-2 rounded-lg bg-[#f48721] text-white font-bold">Save page</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
