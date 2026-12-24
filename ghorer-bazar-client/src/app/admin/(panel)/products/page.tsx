'use client';

import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';
import type { Brand, Category, Product, ProductVariation } from '@/types';

const EMPTY_FORM = {
  _id: '',
  title: '',
  slug: '',
  categorySlug: 'honey-2',
  brandSlug: 'ghorer-bazar',
  shortDescription: '',
  description: '',
  regularPrice: 0,
  salePrice: '',
  costPrice: 0,
  stock: 50,
  badgeText: '',
  sortOrder: 0,
  status: 'active' as 'active' | 'draft' | 'archived',
  isFeatured: false,
  isTopSelling: false,
  image: '',
  imagesText: '',
  hasVariations: false,
  customAttributeLabel: 'Weight / Pack',
  variations: [] as ProductVariation[],
  metaTitle: '',
  metaKeywords: '',
  metaDescription: '',
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [q, setQ] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Form Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<typeof EMPTY_FORM>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const sp = new URLSearchParams({ admin: 'true', limit: '200' });
    if (q.trim()) sp.set('q', q.trim());
    if (catFilter !== 'all') sp.set('category', catFilter);
    if (brandFilter !== 'all') sp.set('brand', brandFilter);
    if (statusFilter !== 'all') sp.set('status', statusFilter);

    const [pRes, cRes, bRes] = await Promise.all([
      clientApi<Product[]>(`/products?${sp.toString()}`),
      clientApi<Category[]>('/categories'),
      clientApi<Brand[]>('/brands'),
    ]);
    if (pRes.success) setProducts(pRes.data || []);
    if (cRes.success) setCategories(cRes.data || []);
    if (bRes.success) setBrands(bRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      _id: p._id,
      title: p.title || '',
      slug: p.slug || '',
      categorySlug: p.categorySlug || 'honey-2',
      brandSlug: p.brandSlug || 'ghorer-bazar',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      regularPrice: p.regularPrice || p.price || 0,
      salePrice: p.salePrice ? String(p.salePrice) : '',
      costPrice: p.costPrice || 0,
      stock: p.stock ?? 0,
      badgeText: p.badgeText || p.badges?.[0] || '',
      sortOrder: p.sortOrder || 0,
      status: (p.status as any) || 'active',
      isFeatured: Boolean(p.isFeatured),
      isTopSelling: Boolean(p.isTopSelling),
      image: p.image || '',
      imagesText: (p.images || []).join('\n'),
      hasVariations: Boolean(p.hasVariations),
      customAttributeLabel: p.customAttributeLabel || 'Weight / Pack',
      variations: p.variations || [],
      metaTitle: p.metaTitle || '',
      metaKeywords: p.metaKeywords || '',
      metaDescription: p.metaDescription || '',
    });
    setModalOpen(true);
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('files', f));
    const res = await clientApi<{ urls: string[] }>('/upload', { method: 'POST', body: fd });
    if (res.success && res.data?.urls?.length) {
      setForm((prev) => ({
        ...prev,
        image: prev.image || res.data!.urls[0],
        imagesText: [prev.imagesText, ...res.data!.urls].filter(Boolean).join('\n'),
      }));
      toast.success(`Uploaded ${res.data.urls.length} image(s)`);
    } else {
      toast.error(res.message || 'Upload failed');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const images = form.imagesText
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      categorySlug: form.categorySlug,
      brandSlug: form.brandSlug,
      shortDescription: form.shortDescription,
      description: form.description,
      regularPrice: Number(form.regularPrice),
      salePrice: form.salePrice !== '' ? Number(form.salePrice) : null,
      costPrice: Number(form.costPrice || 0),
      stock: Number(form.stock || 0),
      badgeText: form.badgeText,
      badges: form.badgeText ? [form.badgeText] : [],
      sortOrder: Number(form.sortOrder || 0),
      status: form.status,
      isFeatured: form.isFeatured,
      isTopSelling: form.isTopSelling,
      image: form.image || images[0] || '/media/company_logo_qJaKf1768887846.png',
      images: images.length ? images : form.image ? [form.image] : [],
      hasVariations: form.hasVariations,
      customAttributeLabel: form.customAttributeLabel,
      variations: form.variations,
      metaTitle: form.metaTitle,
      metaKeywords: form.metaKeywords,
      metaDescription: form.metaDescription,
    };

    const res = form._id
      ? await clientApi(`/products/${form._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await clientApi('/products', { method: 'POST', body: JSON.stringify(payload) });

    setSaving(false);
    if (res.success) {
      toast.success(form._id ? 'Product updated' : 'Product created');
      setModalOpen(false);
      await loadData();
    } else {
      toast.error(res.message || 'Save failed');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    const res = await clientApi(`/products/${id}`, { method: 'DELETE' });
    if (res.success) {
      toast.success('Product deleted');
      await loadData();
    }
  };

  const addVariationRow = () => {
    setForm((prev) => ({
      ...prev,
      variations: [
        ...prev.variations,
        { label: '500g', size: '500g', price: Number(prev.regularPrice) || 500, stock: 25, sku: '', active: true },
      ],
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Products</h1>
          <p className="text-xs text-[#64748b]">{products.length} catalog products · variations, margin, SEO &amp; instant ISR sync</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadData();
        }}
        className="bg-white border border-[#e7eaf0] rounded-xl p-4 flex flex-wrap items-center gap-3 text-xs"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by product name, SKU or slug..."
            className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 outline-none focus:border-[#f48721]"
          />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
        </select>
        <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="all">All brands</option>
          {brands.map((b) => <option key={b._id} value={b.slug}>{b.name}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold">Filter</button>
      </form>

      {/* Table (Exact columns: Product, Category, Price, Margin, Discount, Stock, Status, Actions) */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Margin</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-500">Loading products...</td></tr>
            ) : products.map((p) => {
              const cost = p.costPrice || Math.round(p.price * 0.68);
              const marginPct = p.price > 0 ? Math.round(((p.price - cost) / p.price) * 100) : 0;
              const discPct = p.regularPrice > p.price ? Math.round(((p.regularPrice - p.price) / p.regularPrice) * 100) : 0;
              return (
                <tr key={p._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={p.image} alt={p.title} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                      <div>
                        <p className="font-bold text-[#0f172a] line-clamp-1">{p.title}</p>
                        <p className="text-[11px] text-slate-400">{p.sku || p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">{p.categoryName || p.categorySlug}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-[#0f172a]">{formatBDT(p.price)}</span>
                    {p.regularPrice > p.price && (
                      <span className="block text-[10px] text-slate-400 line-through">{formatBDT(p.regularPrice)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-emerald-700">{marginPct}%</span>
                    <span className="block text-[10px] text-slate-400">Cost: {formatBDT(cost)}</span>
                  </td>
                  <td className="px-4 py-3">
                    {discPct > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">-{discPct}%</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${p.stock <= 0 ? 'text-red-600' : p.stock <= 10 ? 'text-amber-600' : 'text-slate-700'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(p)} className="p-1.5 rounded bg-slate-100 hover:bg-[#f48721] hover:text-white"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => handleDelete(p._id, p.title)} className="p-1.5 rounded bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Full Product Modal (Exact gorerbazar.themedokan.shop/admin/products?edit=...) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="font-extrabold text-lg text-[#0f172a]">
                {form._id ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold mb-1">Product Name *</label>
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Slug</label>
                  <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated-from-name" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Category</label>
                  <select value={form.categorySlug} onChange={(e) => setForm({ ...form, categorySlug: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                    {categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Brand</label>
                  <select value={form.brandSlug} onChange={(e) => setForm({ ...form, brandSlug: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                    {brands.map((b) => <option key={b._id} value={b.slug}>{b.name}</option>)}
                  </select>
                </div>
              </div>

              {/* Pricing & Stock */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold mb-1">Regular Price *</label>
                  <input required type="number" value={form.regularPrice} onChange={(e) => setForm({ ...form, regularPrice: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Sale Price</label>
                  <input type="number" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Cost Price</label>
                  <input type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Stock</label>
                  <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Badge Text</label>
                  <input value={form.badgeText} onChange={(e) => setForm({ ...form, badgeText: e.target.value })} placeholder="Best Selling" className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                </div>
              </div>

              {/* Descriptions */}
              <div className="space-y-3">
                <div>
                  <label className="block font-bold mb-1">Short Description</label>
                  <textarea rows={2} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Detailed Description</label>
                  <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>

              {/* Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold mb-1">Primary Image URL</label>
                  <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/media/... or https://..." className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                  <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#041f1e] text-white font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select multiple images</span>
                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleUploadImages(e.target.files)} />
                  </label>
                </div>
                <div>
                  <label className="block font-bold mb-1">Gallery Image URLs (one per line)</label>
                  <textarea rows={3} value={form.imagesText} onChange={(e) => setForm({ ...form, imagesText: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                </div>
              </div>

              {/* Variations Matrix */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 font-bold text-sm">
                    <input type="checkbox" checked={form.hasVariations} onChange={(e) => setForm({ ...form, hasVariations: e.target.checked })} className="accent-[#f48721]" />
                    <span>Enable Product Variations (Pack / Size / Color)</span>
                  </label>
                  {form.hasVariations && (
                    <button type="button" onClick={addVariationRow} className="px-3 py-1 rounded bg-[#f48721] text-white font-bold">
                      + Add variation
                    </button>
                  )}
                </div>
                {form.hasVariations && (
                  <div className="space-y-2">
                    <input
                      value={form.customAttributeLabel}
                      onChange={(e) => setForm({ ...form, customAttributeLabel: e.target.value })}
                      placeholder="Custom attribute label (e.g. Pack Size)"
                      className="border border-slate-300 rounded px-3 py-1.5 text-xs"
                    />
                    <table className="w-full text-xs border border-slate-200">
                      <thead className="bg-slate-50">
                        <tr><th className="p-2 text-left">Variation</th><th className="p-2 text-left">Price</th><th className="p-2 text-left">Stock</th><th className="p-2 text-left">SKU</th><th className="p-2">Active</th><th className="p-2" /></tr>
                      </thead>
                      <tbody>
                        {form.variations.map((v, idx) => (
                          <tr key={idx} className="border-t border-slate-100">
                            <td className="p-1.5"><input value={v.label} onChange={(e) => { const next = [...form.variations]; next[idx] = { ...v, label: e.target.value }; setForm({ ...form, variations: next }); }} className="w-full border border-slate-300 rounded px-2 py-1" /></td>
                            <td className="p-1.5"><input type="number" value={v.price} onChange={(e) => { const next = [...form.variations]; next[idx] = { ...v, price: Number(e.target.value) }; setForm({ ...form, variations: next }); }} className="w-24 border border-slate-300 rounded px-2 py-1" /></td>
                            <td className="p-1.5"><input type="number" value={v.stock} onChange={(e) => { const next = [...form.variations]; next[idx] = { ...v, stock: Number(e.target.value) }; setForm({ ...form, variations: next }); }} className="w-20 border border-slate-300 rounded px-2 py-1" /></td>
                            <td className="p-1.5"><input value={v.sku || ''} onChange={(e) => { const next = [...form.variations]; next[idx] = { ...v, sku: e.target.value }; setForm({ ...form, variations: next }); }} className="w-28 border border-slate-300 rounded px-2 py-1" /></td>
                            <td className="p-1.5 text-center"><input type="checkbox" checked={v.active} onChange={(e) => { const next = [...form.variations]; next[idx] = { ...v, active: e.target.checked }; setForm({ ...form, variations: next }); }} /></td>
                            <td className="p-1.5"><button type="button" onClick={() => setForm({ ...form, variations: form.variations.filter((_, i) => i !== idx) })} className="text-red-600 font-bold">Remove</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Flags & SEO */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 font-bold pt-5">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-[#f48721]" />
                  <span>Featured Product</span>
                </label>
                <label className="flex items-center gap-2 font-bold pt-5">
                  <input type="checkbox" checked={form.isTopSelling} onChange={(e) => setForm({ ...form, isTopSelling: e.target.checked })} className="accent-[#f48721]" />
                  <span>Top Selling Section</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                <div>
                  <label className="block font-bold mb-1">SEO Meta Title</label>
                  <input value={form.metaTitle} onChange={(e) => setForm({ ...form, metaTitle: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block font-bold mb-1">SEO Meta Keywords</label>
                  <input value={form.metaKeywords} onChange={(e) => setForm({ ...form, metaKeywords: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">SEO Meta Description</label>
                  <textarea rows={2} value={form.metaDescription} onChange={(e) => setForm({ ...form, metaDescription: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={saving} className="px-6 py-2 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white text-xs font-bold">
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
