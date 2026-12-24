'use client';

import React, { useEffect, useState } from 'react';
import { Download, Save } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const TABS = [
  { id: 'general', label: 'General' },
  { id: 'logos', label: 'Logo Settings' },
  { id: 'hero_buttons', label: 'Hero Buttons' },
  { id: 'footer_cta', label: 'Footer CTA' },
  { id: 'store', label: 'Store info' },
  { id: 'shop', label: 'Shop' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'payment', label: 'Payments' },
  { id: 'invoice', label: 'Invoice' },
  { id: 'seo', label: 'SEO & tracking' },
  { id: 'security', label: 'Security' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'backup', label: 'Backups' },
] as const;

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<string>('general');
  const [all, setAll] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await clientApi<Record<string, any>>('/settings');
    if (res.success && res.data) setAll(res.data);
  };
  useEffect(() => { void load(); }, []);

  const cur = all[tab] || {};
  const setField = (key: string, val: any) => {
    setAll((prev) => ({ ...prev, [tab]: { ...(prev[tab] || {}), [key]: val } }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await clientApi(`/settings/${tab}`, { method: 'PUT', body: JSON.stringify(cur) });
    setSaving(false);
    if (res.success) toast.success(`Saved ${tab.replace(/_/g, ' ')} settings & revalidated storefront!`);
    else toast.error(res.message);
  };

  const handleBackupNow = async () => {
    const res = await clientApi<any>('/settings/backup/export');
    if (res.success && res.data) {
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ghorer-bazar-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Full database JSON backup downloaded!');
    }
  };

  const Input = ({ k, label, type = 'text' }: { k: string; label: string; type?: string }) => (
    <div>
      <label className="block font-bold text-slate-700 mb-1">{label}</label>
      <div className="flex items-center gap-2">
        {type === 'color' && (
          <input
            type="color"
            value={cur[k] || '#f48721'}
            onChange={(e) => setField(k, e.target.value)}
            className="w-9 h-9 rounded border border-slate-300 cursor-pointer p-0.5"
          />
        )}
        <input
          type={type === 'color' ? 'text' : type}
          value={cur[k] ?? ''}
          onChange={(e) => setField(k, type === 'number' ? Number(e.target.value) : e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[#f48721]"
        />
      </div>
    </div>
  );

  const Check = ({ k, label }: { k: string; label: string }) => (
    <label className="flex items-center gap-2 font-semibold text-slate-700">
      <input type="checkbox" checked={Boolean(cur[k])} onChange={(e) => setField(k, e.target.checked)} className="accent-[#f48721]" />
      <span>{label}</span>
    </label>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Store Settings</h1>
        <p className="text-xs text-[#64748b]">All 13 configuration modules synced directly to the live Next.js storefront &amp; invoice generator</p>
      </div>

      {/* 13 Settings Tabs */}
      <div className="bg-white border border-[#e7eaf0] rounded-xl p-2 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === t.id ? 'bg-[#f48721] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#e7eaf0] rounded-2xl p-6 space-y-5 text-xs">
        {tab === 'general' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input k="name" label="Store Name" />
            <Input k="tagline" label="Tagline" />
            <Input k="currency" label="Currency Code" />
            <Input k="currencySymbol" label="Currency Symbol" />
            <Input k="timezone" label="Timezone" />
            <Input k="language" label="Default Language" />
            <Input k="primary" label="Primary Color" type="color" />
            <Input k="secondary" label="Secondary Color" type="color" />
            <Input k="headerBg" label="Header Background" type="color" />
            <Input k="catnavBg" label="Category Nav Background" type="color" />
            <Input k="catnavText" label="Category Nav Text" type="color" />
            <Input k="buttonColor" label="Button Color" type="color" />
            <Input k="waButtonText" label="WhatsApp Button Text" />
            <Input k="headerOrderButtonText" label="Header Order Button Text" />
            <Input k="productOrderButtonText" label="Product Order Button Text" />
            <Input k="phone" label="Hotline Phone" />
            <Input k="whatsapp" label="WhatsApp Number" />
            <Input k="email" label="Support Email" type="email" />
          </div>
        )}

        {tab === 'logos' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[['logoUrl', 'Header Logo URL'], ['footerLogoUrl', 'Footer Logo URL'], ['faviconUrl', 'Favicon URL']].map(([k, label]) => (
              <div key={k} className="border rounded-xl p-4 space-y-3 bg-slate-50">
                <Input k={k} label={label} />
                {cur[k] && <img src={cur[k]} alt={label} className="h-14 object-contain bg-white p-2 rounded border" />}
              </div>
            ))}
          </div>
        )}

        {tab === 'hero_buttons' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input k="heroButton1Text" label="Hero Button 1 Text" />
            <Input k="heroButton1Link" label="Hero Button 1 Link" />
            <Input k="heroButton1Bg" label="Hero Button 1 Background" type="color" />
            <Input k="heroButton1TextColor" label="Hero Button 1 Text Color" type="color" />
            <Input k="heroButton2Text" label="Hero Button 2 Text" />
            <Input k="heroButton2Link" label="Hero Button 2 Link" />
            <Input k="heroButton2Bg" label="Hero Button 2 Background" type="color" />
            <Input k="heroButton2TextColor" label="Hero Button 2 Text Color" type="color" />
          </div>
        )}

        {tab === 'footer_cta' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input k="heading" label="CTA Heading" />
            <Input k="btnText" label="CTA Button Text" />
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">Description</label>
              <textarea rows={2} value={cur.description || ''} onChange={(e) => setField('description', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <Input k="bg" label="CTA Background" type="color" />
            <Input k="btnBg" label="Button Background" type="color" />
          </div>
        )}

        {tab === 'store' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input k="legalName" label="Legal Business Name" />
            <Input k="tradeLicence" label="Trade Licence #" />
            <Input k="binVat" label="BIN / VAT Registration" />
            <Input k="supportHours" label="Support Hours" />
            <Input k="supportPhone" label="Support Phone" />
            <Input k="supportEmail" label="Support Email" type="email" />
            <Input k="addressLine1" label="Address Line 1" />
            <Input k="addressLine2" label="Address Line 2" />
            <Input k="city" label="City" />
            <Input k="postcode" label="Postcode" />
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">Return Policy Summary</label>
              <textarea rows={3} value={cur.returnPolicy || ''} onChange={(e) => setField('returnPolicy', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        )}

        {tab === 'shop' && (
          <div className="space-y-4 max-w-xl">
            <Input k="addToCartText" label="Add to Cart Button Label" />
            <Input k="cartButtonText" label="Cart Button Label" />
            <Input k="checkoutButtonText" label="Checkout Button Label" />
            <div className="flex flex-wrap gap-6 pt-2">
              <Check k="reviewsEnabled" label="Enable Customer Product Reviews" />
              <Check k="reviewsAutoApprove" label="Auto-Approve Reviews" />
            </div>
          </div>
        )}

        {tab === 'shipping' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input k="insideDhaka" label="Inside Dhaka Charge (৳)" type="number" />
            <Input k="outsideDhaka" label="Outside Dhaka Charge (৳)" type="number" />
            <Input k="freeThreshold" label="Free Delivery Order Threshold (৳)" type="number" />
            <Input k="flatRate" label="Flat Rate Charge (৳)" type="number" />
            <Input k="deliveryTimeInside" label="Delivery Time Inside Dhaka" />
            <Input k="deliveryTimeOutside" label="Delivery Time Outside Dhaka" />
            <div className="sm:col-span-2"><Check k="flatRateEnabled" label="Use Flat Rate nationwide instead of Inside/Outside Dhaka" /></div>
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">Shipping Policy Note</label>
              <textarea rows={2} value={cur.policy || ''} onChange={(e) => setField('policy', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        )}

        {tab === 'payment' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border">
              <Check k="codEnabled" label="Cash On Delivery" />
              <Check k="bkashEnabled" label="bKash" />
              <Check k="nagadEnabled" label="Nagad" />
              <Check k="sslcommerzEnabled" label="SSLCommerz" />
              <Check k="deshipayEnabled" label="DeshiPay" />
              <Check k="uddoktapayEnabled" label="UddoktaPay" />
              <Check k="zinipayEnabled" label="ZiniPay" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input k="codMaxAmount" label="COD Max Order Amount (৳)" type="number" />
              <Input k="onlineDiscountPercent" label="Full Advance Online Discount (%)" type="number" />
              <div className="pt-6"><Check k="onlineDiscountEnabled" label="Enable Online Payment Discount" /></div>
            </div>
            <Input k="paymentNote" label="Checkout Payment Note" />
            <div>
              <label className="block font-bold mb-1">COD Instructions</label>
              <textarea rows={2} value={cur.codInstructions || ''} onChange={(e) => setField('codInstructions', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        )}

        {tab === 'invoice' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input k="prefix" label="Invoice Prefix" />
                <Input k="startingNumber" label="Starting Number" type="number" />
              </div>
              <Input k="companyName" label="Company Name" />
              <Input k="invoiceLogoUrl" label="Invoice Logo URL" />
              <div className="grid grid-cols-2 gap-3">
                <Input k="invPhone" label="Phone" />
                <Input k="invEmail" label="Email" />
              </div>
              <Input k="accentColor" label="Accent Color" type="color" />
              <Input k="address" label="Company Address" />
              <Input k="footerText" label="Invoice Footer Message" />
              <div className="flex gap-6 pt-2">
                <Check k="showLogo" label="Show Logo" />
                <Check k="showSignature" label="Show Signature Line" />
              </div>
            </div>
            {/* Live A4 Preview */}
            <div className="lg:col-span-6 border-2 rounded-xl p-5 bg-slate-50/70 space-y-4">
              <div className="flex justify-between items-start border-b-2 pb-3" style={{ borderColor: cur.accentColor || '#f48721' }}>
                <div>
                  <h3 className="font-extrabold text-base">{cur.companyName || 'Ghorer Bazar'}</h3>
                  <p className="text-[11px] text-slate-500">{cur.address}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold" style={{ color: cur.accentColor || '#f48721' }}>INVOICE</p>
                  <p className="text-[11px]">{cur.prefix || 'GB'}-INV-{cur.startingNumber || 1001}</p>
                </div>
              </div>
              <table className="w-full text-[11px]">
                <thead><tr className="border-b"><th className="py-1 text-left">পণ্য</th><th className="py-1 text-right">একক মূল্য</th><th className="py-1 text-center">পরিমাণ</th><th className="py-1 text-right">মোট</th></tr></thead>
                <tbody><tr><td className="py-2 font-semibold">Patali Gurr 2kg</td><td className="text-right">৳1,550</td><td className="text-center">1</td><td className="text-right font-bold">৳1,550</td></tr></tbody>
              </table>
              <p className="text-[11px] text-slate-500 border-t pt-2">{cur.footerText}</p>
            </div>
          </div>
        )}

        {tab === 'seo' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input k="metaTitle" label="Default Meta Title" />
            <Input k="canonicalUrl" label="Canonical Base URL" />
            <div className="sm:col-span-2"><label className="block font-bold mb-1">Meta Description</label><textarea rows={2} value={cur.metaDescription || ''} onChange={(e) => setField('metaDescription', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
            <Input k="metaKeywords" label="Meta Keywords" />
            <Input k="robots" label="Robots Directive" />
            <Input k="productTitleTemplate" label="Product Title Template" />
            <Input k="productDescriptionTemplate" label="Product Description Template" />
            <Input k="gaId" label="Google Analytics 4 ID (G-...)" />
            <Input k="gtmId" label="Google Tag Manager ID (GTM-...)" />
            <Input k="fbPixelId" label="Facebook Pixel ID" />
            <Input k="capiToken" label="Meta Conversions API Token" />
            <div className="sm:col-span-2"><label className="block font-bold mb-1">Custom Header Code</label><textarea rows={2} value={cur.codeHeader || ''} onChange={(e) => setField('codeHeader', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" /></div>
            <div className="sm:col-span-2"><label className="block font-bold mb-1">Custom CSS</label><textarea rows={2} value={cur.customCss || ''} onChange={(e) => setField('customCss', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono" /></div>
          </div>
        )}

        {tab === 'security' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input k="maxLoginAttempts" label="Max Login Attempts" type="number" />
            <Input k="lockoutMinutes" label="Lockout Minutes" type="number" />
            <Input k="sessionTimeout" label="Session Timeout (minutes)" type="number" />
            <Input k="passwordMinLength" label="Min Password Length" type="number" />
            <div className="sm:col-span-2"><label className="block font-bold mb-1">Admin IP Whitelist (one per line)</label><textarea rows={2} value={cur.adminIpWhitelist || ''} onChange={(e) => setField('adminIpWhitelist', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" /></div>
            <Check k="forceHttps" label="Force HTTPS redirects" />
            <Check k="blockAdminIndexing" label="Block Search Indexing on /admin/*" />
            <Check k="recaptchaOnLogin" label="Require reCAPTCHA on Login" />
            <Check k="recaptchaOnCheckout" label="Require reCAPTCHA on Checkout" />
          </div>
        )}

        {tab === 'maintenance' && (
          <div className="space-y-4 max-w-xl">
            <Check k="maintenanceMode" label="Enable Storefront Maintenance Mode" />
            <Input k="headline" label="Maintenance Headline" />
            <div><label className="block font-bold mb-1">Maintenance Message</label><textarea rows={3} value={cur.message || ''} onChange={(e) => setField('message', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" /></div>
            <Input k="endsAt" label="Estimated End Time" type="datetime-local" />
            <Input k="allowIps" label="Allowed Bypass IPs" />
          </div>
        )}

        {tab === 'backup' && (
          <div className="space-y-5 max-w-xl">
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between gap-4">
              <div>
                <p className="font-bold text-sm text-[#0f172a]">Instant Database Backup</p>
                <p className="text-xs text-slate-600">Export products, categories, orders, coupons, CMS pages, landing pages &amp; settings as JSON.</p>
              </div>
              <button type="button" onClick={handleBackupNow} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold shrink-0">
                <Download className="w-4 h-4" /> Back up now
              </button>
            </div>
            <Check k="autoEnabled" label="Enable Automated Scheduled Backups" />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-bold mb-1">Frequency</label>
                <select value={cur.frequency || 'daily'} onChange={(e) => setField('frequency', e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                  <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
                </select>
              </div>
              <Input k="retain" label="Retain Last N Backups" type="number" />
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : `Save ${tab.replace(/_/g, ' ')} settings`}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
