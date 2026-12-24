'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function AdminHeroSliderPage() {
  const [slides, setSlides] = useState<any[]>([]);
  const [opts, setOpts] = useState<any>({
    sliderEnabled: true,
    autoplay: true,
    autoplayDelay: 8000,
    showArrows: true,
    showDots: true,
    videoType: 'none',
    videoUrl: '',
    videoPoster: '',
    videoAutoplay: true,
    videoLoop: true,
    videoSound: 'muted',
  });
  const [newSlide, setNewSlide] = useState({ title: '', desktopImage: '', mobileImage: '', buttonLink: '/collections/offer-zone' });

  const load = async () => {
    const [slRes, setRes] = await Promise.all([
      clientApi<any[]>('/cms/hero-slides'),
      clientApi<Record<string, any>>('/settings'),
    ]);
    if (slRes.success) setSlides(slRes.data || []);
    if (setRes.success && setRes.data?.hero_options) setOpts((o: any) => ({ ...o, ...setRes.data!.hero_options }));
  };
  useEffect(() => { void load(); }, []);

  const move = (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= slides.length) return;
    const next = [...slides];
    [next[idx], next[t]] = [next[t], next[idx]];
    setSlides(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Hero Slider &amp; Video Hero</h1>
        <button
          type="button"
          onClick={async () => {
            await clientApi('/cms/hero-slides/reorder', { method: 'POST', body: JSON.stringify({ orderedIds: slides.map((s) => s._id) }) });
            toast.success('Slide order saved');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold"
        >
          <Save className="w-4 h-4" /> Save order
        </button>
      </div>

      {/* Slides Table */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[#64748b] uppercase">
            <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Desktop</th><th className="px-4 py-3">Mobile</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Link</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {slides.map((s, idx) => (
              <tr key={s._id}>
                <td className="px-4 py-3 font-bold">{idx + 1}</td>
                <td className="px-4 py-3"><img src={s.desktopImage} alt="" className="h-12 w-28 object-cover rounded border" /></td>
                <td className="px-4 py-3"><img src={s.mobileImage} alt="" className="h-12 w-16 object-cover rounded border" /></td>
                <td className="px-4 py-3 font-bold">{s.title}</td>
                <td className="px-4 py-3 text-slate-500">{s.buttonLink}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await clientApi(`/cms/hero-slides/${s._id}`, { method: 'PUT', body: JSON.stringify({ isActive: !s.isActive }) });
                      await load();
                    }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {s.isActive ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right space-x-1">
                  <button type="button" onClick={() => move(idx, -1)} className="p-1.5 rounded bg-slate-100"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => move(idx, 1)} className="p-1.5 rounded bg-slate-100"><ArrowDown className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { await clientApi(`/cms/hero-slides/${s._id}`, { method: 'DELETE' }); await load(); }} className="p-1.5 rounded bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Slide */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await clientApi('/cms/hero-slides', {
            method: 'POST',
            body: JSON.stringify({ ...newSlide, mobileImage: newSlide.mobileImage || newSlide.desktopImage, sortOrder: slides.length + 1, isActive: true }),
          });
          toast.success('Hero slide added');
          setNewSlide({ title: '', desktopImage: '', mobileImage: '', buttonLink: '/collections/offer-zone' });
          await load();
        }}
        className="bg-white border border-[#e7eaf0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
      >
        <input required value={newSlide.title} onChange={(e) => setNewSlide({ ...newSlide, title: e.target.value })} placeholder="Slide Title" className="border border-slate-300 rounded-lg px-3 py-2" />
        <input required value={newSlide.desktopImage} onChange={(e) => setNewSlide({ ...newSlide, desktopImage: e.target.value })} placeholder="Desktop Image URL" className="border border-slate-300 rounded-lg px-3 py-2" />
        <input value={newSlide.mobileImage} onChange={(e) => setNewSlide({ ...newSlide, mobileImage: e.target.value })} placeholder="Mobile Image URL" className="border border-slate-300 rounded-lg px-3 py-2" />
        <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#041f1e] text-white font-bold py-2"><Plus className="w-4 h-4" />Add Slide</button>
      </form>

      {/* Video Hero & Slider Behaviour Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3">
          <h2 className="font-bold text-sm">Hero Video (Optional)</h2>
          <select value={opts.videoType} onChange={(e) => setOpts({ ...opts, videoType: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
            <option value="none">None (Use Image Slider)</option>
            <option value="mp4">Direct MP4 Video URL</option>
          </select>
          <input value={opts.videoUrl} onChange={(e) => setOpts({ ...opts, videoUrl: e.target.value })} placeholder="Video URL (.mp4)" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          <input value={opts.videoPoster} onChange={(e) => setOpts({ ...opts, videoPoster: e.target.value })} placeholder="Poster Image URL" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={opts.videoAutoplay} onChange={(e) => setOpts({ ...opts, videoAutoplay: e.target.checked })} /> Autoplay</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={opts.videoLoop} onChange={(e) => setOpts({ ...opts, videoLoop: e.target.checked })} /> Loop</label>
            <select value={opts.videoSound} onChange={(e) => setOpts({ ...opts, videoSound: e.target.value })} className="border border-slate-300 rounded px-2 py-1 bg-white">
              <option value="muted">Muted</option>
              <option value="unmuted">Unmuted</option>
            </select>
          </div>
          <button type="button" onClick={async () => { await clientApi('/settings/hero_options', { method: 'PUT', body: JSON.stringify(opts) }); toast.success('Video hero settings saved'); }} className="px-4 py-2 rounded-lg bg-[#f48721] text-white font-bold">Save video</button>
        </div>

        <div className="bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3">
          <h2 className="font-bold text-sm">Slider Behaviour</h2>
          <label className="flex items-center gap-2"><input type="checkbox" checked={opts.sliderEnabled} onChange={(e) => setOpts({ ...opts, sliderEnabled: e.target.checked })} /> Hero Slider enabled</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={opts.autoplay} onChange={(e) => setOpts({ ...opts, autoplay: e.target.checked })} /> Auto play</label>
          <div><label className="block font-bold mb-1">Auto play delay (ms)</label><input type="number" value={opts.autoplayDelay} onChange={(e) => setOpts({ ...opts, autoplayDelay: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={opts.showArrows} onChange={(e) => setOpts({ ...opts, showArrows: e.target.checked })} /> Show prev / next arrows</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={opts.showDots} onChange={(e) => setOpts({ ...opts, showDots: e.target.checked })} /> Show dots</label>
          <button type="button" onClick={async () => { await clientApi('/settings/hero_options', { method: 'PUT', body: JSON.stringify(opts) }); toast.success('Slider options saved'); }} className="px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold">Save options</button>
        </div>
      </div>
    </div>
  );
}
