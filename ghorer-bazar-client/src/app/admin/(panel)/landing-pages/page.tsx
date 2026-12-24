'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Copy, Edit2, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import type { Product } from '@/types';

const EMPTY_LP = {
  _id: '',
  productId: '',
  productSlug: '',
  title: '',
  slug: '',
  badgeText: '100% খাঁটি ও অর্গানিক',
  shortDescription: '',
  description: '',
  regularPrice: '',
  salePrice: '',
  discountText: '',
  stockText: 'স্টকে আছে',
  stockQuantity: 100,
  heroImage: '',
  ctaText: 'এখনই অর্ডার করুন',
  ctaNote: 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা',
  shippingInfo: 'ঢাকার ভিতরে ১-২ দিন, ঢাকার বাইরে ২-৪ দিন',
  deliveryInfo: 'Inside Dhaka ৳70 | Outside Dhaka ৳130',
  features: [{ icon: 'check-circle', title: '', body: '' }],
  highlights: [{ icon: 'star', title: '', body: '' }],
  specs: [{ icon: 'package', title: '', body: '' }],
  reassurances: [{ icon: 'shield-check', title: '', body: '' }],
  sections: { benefits: true, details: true, gallery: true, pricing: true, delivery: true, order: true, extra: true },
  metaTitle: '',
  metaDescription: '',
  status: 'published' as 'published' | 'draft',
};

export default function AdminLandingPagesPage() {
  const [list, setList] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState<typeof EMPTY_LP | null>(null);

  const load = async () => {
    const sp = new URLSearchParams();
    if (q.trim()) sp.set('q', q.trim());
    if (status !== 'all') sp.set('status', status);
    const [lpRes, pRes] = await Promise.all([
      clientApi<any[]>(`/cms/landing-pages?${sp.toString()}`),
      clientApi<Product[]>('/products?admin=true&limit=100'),
    ]);
    if (lpRes.success) setList(lpRes.data || []);
    if (pRes.success) setProducts(pRes.data || []);
  };
  useEffect(() => { void load(); }, []);

  const openEdit = (lp: any) => {
    setEditing({
      _id: lp._id,
      productId: typeof lp.productId === 'object' ? lp.productId?._id || '' : lp.productId || '',
      productSlug: lp.productSlug || '',
      title: lp.title || '',
      slug: lp.slug || '',
      badgeText: lp.badgeText || '',
      shortDescription: lp.shortDescription || '',
      description: lp.description || '',
      regularPrice: lp.regularPrice != null ? String(lp.regularPrice) : '',
      salePrice: lp.salePrice != null ? String(lp.salePrice) : '',
      discountText: lp.discountText || '',
      stockText: lp.stockText || '',
      stockQuantity: lp.stockQuantity || 100,
      heroImage: lp.heroImage || '',
      ctaText: lp.ctaText || 'অর্ডার করুন',
      ctaNote: lp.ctaNote || '',
      shippingInfo: lp.shippingInfo || '',
      deliveryInfo: lp.deliveryInfo || '',
      features: lp.features?.length ? lp.features : [{ icon: 'check-circle', title: '', body: '' }],
      highlights: lp.highlights?.length ? lp.highlights : [{ icon: 'star', title: '', body: '' }],
      specs: lp.specs?.length ? lp.specs : [{ icon: 'package', title: '', body: '' }],
      reassurances: lp.reassurances?.length ? lp.reassurances : [{ icon: 'shield-check', title: '', body: '' }],
      sections: lp.sections || EMPTY_LP.sections,
      metaTitle: lp.metaTitle || '',
      metaDescription: lp.metaDescription || '',
      status: lp.status || 'published',
    });
  };

  const saveLandingPage = async (e: React.FormEvent, openPreviewAfter = false) => {
    e.preventDefault();
    if (!editing) return;
    const linkedProd = products.find((p) => p._id === editing.productId);
    const payload: any = {
      ...editing,
      productId: editing.productId || null,
      productSlug: linkedProd?.slug || editing.productSlug,
      regularPrice: editing.regularPrice !== '' ? Number(editing.regularPrice) : null,
      salePrice: editing.salePrice !== '' ? Number(editing.salePrice) : null,
      features: editing.features.filter((r) => r.title || r.body),
      highlights: editing.highlights.filter((r) => r.title || r.body),
      specs: editing.specs.filter((r) => r.title || r.body),
      reassurances: editing.reassurances.filter((r) => r.title || r.body),
    };
    delete payload._id;

    const res = editing._id
      ? await clientApi(`/cms/landing-pages/${editing._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await clientApi('/cms/landing-pages', { method: 'POST', body: JSON.stringify(payload) });

    if (res.success) {
      toast.success('Landing page saved!');
      const finalSlug = res.data?.slug || editing.slug;
      setEditing(null);
      await load();
      if (openPreviewAfter && finalSlug) window.open(`/lp/${finalSlug}`, '_blank');
    } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Landing Page Builder</h1>
          <p className="text-xs text-[#64748b]">Create high-converting single-product campaign landing pages at /lp/&lt;slug&gt; with instant COD checkout</p>
        </div>
        <button type="button" onClick={() => setEditing(EMPTY_LP)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold">
          <Plus className="w-4 h-4" /> New Landing Page
        </button>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void load(); }} className="bg-white border border-[#e7eaf0] rounded-xl p-4 flex flex-wrap gap-2.5 text-xs">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or slug..." className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="all">All status</option><option value="published">Published</option><option value="draft">Draft</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold">Filter</button>
      </form>

      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Linked Product</th><th className="px-4 py-3">Slug / URL</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((lp) => (
              <tr key={lp._id}>
                <td className="px-4 py-3 font-bold text-[#0f172a]">{lp.title}</td>
                <td className="px-4 py-3 text-slate-600">{lp.productId?.title || lp.productSlug || 'Manual'}</td>
                <td className="px-4 py-3 font-mono text-[#f48721]"><Link href={`/lp/${lp.slug}`} target="_blank" className="hover:underline">/lp/{lp.slug}</Link></td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${lp.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{lp.status}</span></td>
                <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                  <Link href={`/lp/${lp.slug}`} target="_blank" className="inline-flex p-1.5 rounded bg-slate-100" title="Preview"><ExternalLink className="w-3.5 h-3.5" /></Link>
                  <button type="button" onClick={() => openEdit(lp)} className="p-1.5 rounded bg-slate-100 hover:bg-[#f48721] hover:text-white"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { await clientApi(`/cms/landing-pages/${lp._id}/duplicate`, { method: 'POST' }); toast.success('Duplicated'); await load(); }} className="p-1.5 rounded bg-slate-100" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { await clientApi(`/cms/landing-pages/${lp._id}`, { method: 'DELETE' }); toast.success('Deleted'); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={(e) => saveLandingPage(e, false)} className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl text-xs">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center z-10">
              <h2 className="font-extrabold text-base">{editing._id ? 'Edit Landing Page' : 'Build Landing Page'}</h2>
              <button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold mb-1">Link Product (Optional)</label>
                  <select value={editing.productId} onChange={(e) => { const p = products.find((x) => x._id === e.target.value); setEditing({ ...editing, productId: e.target.value, productSlug: p?.slug || '', heroImage: editing.heroImage || p?.image || '' }); }} className="w-full border rounded-lg px-3 py-2 bg-white">
                    <option value="">— No product (manual content) —</option>
                    {products.map((p) => <option key={p._id} value={p._id}>{p.title} (৳{p.price})</option>)}
                  </select>
                </div>
                <div><label className="block font-bold mb-1">Badge Text</label><input value={editing.badgeText} onChange={(e) => setEditing({ ...editing, badgeText: e.target.value })} className="w-full border rounded-lg px-3 py-2" /></div>
                <div><label className="block font-bold mb-1">Landing Page Title *</label><input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
                <div><label className="block font-bold mb-1">Slug (/lp/&lt;slug&gt;)</label><input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="auto-generated" className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border">
                <div><label className="block font-bold mb-1">Regular Price</label><input type="number" value={editing.regularPrice} onChange={(e) => setEditing({ ...editing, regularPrice: e.target.value })} className="w-full border rounded px-2.5 py-1.5 bg-white" /></div>
                <div><label className="block font-bold mb-1">Sale Price</label><input type="number" value={editing.salePrice} onChange={(e) => setEditing({ ...editing, salePrice: e.target.value })} className="w-full border rounded px-2.5 py-1.5 bg-white" /></div>
                <div><label className="block font-bold mb-1">Discount Text</label><input value={editing.discountText} onChange={(e) => setEditing({ ...editing, discountText: e.target.value })} className="w-full border rounded px-2.5 py-1.5 bg-white" /></div>
                <div><label className="block font-bold mb-1">Hero Image URL</label><input value={editing.heroImage} onChange={(e) => setEditing({ ...editing, heroImage: e.target.value })} className="w-full border rounded px-2.5 py-1.5 bg-white" /></div>
              </div>

              <textarea rows={2} value={editing.shortDescription} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} placeholder="Short description" className="w-full border rounded-lg px-3 py-2" />
              <textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="Detailed description" className="w-full border rounded-lg px-3 py-2" />

              {/* Repeatable Benefits */}
              <div className="border rounded-xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold">Benefits / Features</span>
                  <button type="button" onClick={() => setEditing({ ...editing, features: [...editing.features, { icon: 'check-circle', title: '', body: '' }] })} className="px-2.5 py-1 rounded bg-slate-100 font-bold">+ Add row</button>
                </div>
                {editing.features.map((f, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input value={f.title} onChange={(e) => { const n = [...editing.features]; n[idx] = { ...f, title: e.target.value }; setEditing({ ...editing, features: n }); }} placeholder="Benefit title" className="border rounded px-2.5 py-1.5" />
                    <input value={f.body} onChange={(e) => { const n = [...editing.features]; n[idx] = { ...f, body: e.target.value }; setEditing({ ...editing, features: n }); }} placeholder="Benefit details" className="border rounded px-2.5 py-1.5" />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={editing.ctaText} onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })} placeholder="CTA Button Text" className="border rounded-lg px-3 py-2" />
                <input value={editing.ctaNote} onChange={(e) => setEditing({ ...editing, ctaNote: e.target.value })} placeholder="Note under CTA button" className="border rounded-lg px-3 py-2" />
                <input value={editing.shippingInfo} onChange={(e) => setEditing({ ...editing, shippingInfo: e.target.value })} placeholder="Shipping info" className="border rounded-lg px-3 py-2" />
                <input value={editing.deliveryInfo} onChange={(e) => setEditing({ ...editing, deliveryInfo: e.target.value })} placeholder="Delivery charge info" className="border rounded-lg px-3 py-2" />
              </div>

              <div className="flex flex-wrap gap-4 border-t pt-3">
                {(['benefits', 'details', 'gallery', 'pricing', 'delivery', 'order'] as const).map((k) => (
                  <label key={k} className="flex items-center gap-1.5 capitalize font-semibold">
                    <input type="checkbox" checked={editing.sections[k]} onChange={(e) => setEditing({ ...editing, sections: { ...editing.sections, [k]: e.target.checked } })} />
                    {k}
                  </label>
                ))}
                <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as any })} className="ml-auto border rounded px-3 py-1 bg-white font-bold">
                  <option value="published">Published</option><option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div className="sticky bottom-0 bg-slate-50 border-t px-6 py-4 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border font-bold">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#041f1e] text-white font-bold">Save landing page</button>
              <button type="button" onClick={(e) => saveLandingPage(e as any, true)} className="px-5 py-2 rounded-lg bg-[#f48721] text-white font-bold">Save &amp; preview</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
