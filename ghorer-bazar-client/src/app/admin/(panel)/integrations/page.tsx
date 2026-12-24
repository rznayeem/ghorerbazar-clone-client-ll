'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

const TABS = [
  { id: 'integrations_payments', label: 'Payments' },
  { id: 'integrations_auth', label: 'Customer login' },
  { id: 'integrations_email', label: 'Email (SMTP)' },
  { id: 'integrations_sms', label: 'SMS' },
  { id: 'integrations_courier', label: 'Couriers' },
  { id: 'integrations_meta', label: 'Meta & reCAPTCHA' },
  { id: 'integrations_webhooks', label: 'Webhooks' },
] as const;

export default function AdminIntegrationsPage() {
  const [tab, setTab] = useState<string>('integrations_payments');
  const [all, setAll] = useState<Record<string, any>>({});
  const [testTarget, setTestTarget] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    clientApi<Record<string, any>>('/settings').then((res) => {
      if (res.success && res.data) setAll(res.data);
    });
  }, []);

  const cur = all[tab] || {};
  const setField = (k: string, v: any) => setAll((p) => ({ ...p, [tab]: { ...(p[tab] || {}), [k]: v } }));

  const saveTab = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await clientApi(`/settings/${tab}`, { method: 'PUT', body: JSON.stringify(cur) });
    setSaving(false);
    if (res.success) toast.success('Integration credentials saved');
    else toast.error(res.message);
  };

  const runTest = async (type: string) => {
    const res = await clientApi('/settings/test-action', {
      method: 'POST',
      body: JSON.stringify({ type, target: testTarget, config: cur }),
    });
    if (res.success) toast.success(res.message || 'Live connection test passed');
    else toast.error(res.message || `Live ${type} test failed`);
  };

  const F = ({ k, label, type = 'text' }: { k: string; label: string; type?: string }) => (
    <div>
      <label className="block font-bold text-slate-700 mb-1">{label}</label>
      <input
        type={type}
        value={cur[k] ?? ''}
        onChange={(e) => setField(k, type === 'number' ? Number(e.target.value) : e.target.value)}
        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
      />
    </div>
  );

  const C = ({ k, label }: { k: string; label: string }) => (
    <label className="flex items-center gap-2 font-bold text-slate-800">
      <input type="checkbox" checked={Boolean(cur[k])} onChange={(e) => setField(k, e.target.checked)} className="accent-[#f48721]" />
      <span>{label}</span>
    </label>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0f172a]">Integrations</h1>
        <p className="text-xs text-[#64748b]">Configure BD payment gateways, Google OAuth, SMTP email, SMS gateway, Pathao/Steadfast/BDCourier, Meta CAPI &amp; Webhooks</p>
      </div>

      <div className="bg-white border border-[#e7eaf0] rounded-xl p-2 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${tab === t.id ? 'bg-[#f48721] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={saveTab} className="bg-white border border-[#e7eaf0] rounded-2xl p-6 space-y-6 text-xs">
        {tab === 'integrations_payments' && (
          <div className="space-y-5">
            <div className="border rounded-xl p-4 space-y-3 bg-slate-50/60">
              <C k="bkashEnabled" label="bKash Tokenized Checkout" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><F k="bkashUsername" label="Username" /><F k="bkashPassword" label="Password" type="password" /><F k="bkashAppKey" label="App Key" /><F k="bkashAppSecret" label="App Secret" type="password" /><F k="bkashBaseUrl" label="Base URL" /></div>
            </div>
            <div className="border rounded-xl p-4 space-y-3 bg-slate-50/60">
              <div className="flex gap-6"><C k="nagadEnabled" label="Nagad Gateway" /><C k="nagadSandbox" label="Sandbox Mode" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><F k="nagadMerchantId" label="Merchant ID" /><F k="nagadMerchantNumber" label="Merchant Number" /><F k="nagadBaseUrl" label="Base URL" /></div>
            </div>
            <div className="border rounded-xl p-4 space-y-3 bg-slate-50/60">
              <div className="flex gap-6"><C k="sslEnabled" label="SSLCommerz" /><C k="sslSandbox" label="Sandbox Mode" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F k="sslStoreId" label="Store ID" /><F k="sslStorePassword" label="Store Password" type="password" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="border rounded-xl p-4 space-y-2"><C k="deshipayEnabled" label="DeshiPay" /><F k="deshipayApiKey" label="API Key" /><F k="deshipayBaseUrl" label="Base URL" /></div>
              <div className="border rounded-xl p-4 space-y-2"><C k="uddoktapayEnabled" label="UddoktaPay" /><F k="uddoktapayApiKey" label="API Key" /><F k="uddoktapayBaseUrl" label="Base URL" /></div>
              <div className="border rounded-xl p-4 space-y-2"><C k="zinipayEnabled" label="ZiniPay" /><F k="zinipayApiKey" label="API Key" /><F k="zinipayBaseUrl" label="Base URL" /></div>
            </div>
          </div>
        )}

        {tab === 'integrations_auth' && (
          <div className="space-y-4 max-w-xl">
            <C k="googleEnabled" label="Enable Google OAuth Customer Login" />
            <F k="googleClientId" label="Google Client ID" />
            <F k="googleClientSecret" label="Google Client Secret" type="password" />
            <F k="googleRedirectUri" label="Redirect URI" />
          </div>
        )}

        {tab === 'integrations_email' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F k="host" label="SMTP Host" /><F k="port" label="Port" type="number" /><F k="encryption" label="Encryption (tls/ssl)" />
              <F k="username" label="SMTP Username" /><F k="password" label="SMTP Password" type="password" /><F k="fromName" label="From Name" /><F k="fromEmail" label="From Email" type="email" />
            </div>
            <div className="flex gap-2 max-w-md pt-2 border-t">
              <input value={testTarget} onChange={(e) => setTestTarget(e.target.value)} placeholder="test@example.com" className="flex-1 border rounded-lg px-3 py-2" />
              <button type="button" onClick={() => runTest('smtp_email')} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold"><Send className="w-3.5 h-3.5" />Send test</button>
            </div>
          </div>
        )}

        {tab === 'integrations_sms' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F k="provider" label="SMS Provider (bulksmsbd / sslwireless)" /><F k="senderId" label="Sender ID" /><F k="apiKey" label="API Key" />
              <F k="baseUrl" label="Base URL" /><F k="smsUsername" label="Username" /><F k="smsPassword" label="Password" type="password" />
            </div>
            <div className="flex gap-6"><C k="orderSmsEnabled" label="Send Order Confirmation SMS" /><C k="deliverySmsEnabled" label="Send Dispatch / Delivery SMS" /></div>
            <div><label className="block font-bold mb-1">Order SMS Template</label><textarea rows={2} value={cur.orderTemplate || ''} onChange={(e) => setField('orderTemplate', e.target.value)} className="w-full border rounded-lg px-3 py-2" /></div>
            <div className="flex gap-2 max-w-md pt-2 border-t">
              <input value={testTarget} onChange={(e) => setTestTarget(e.target.value)} placeholder="01XXXXXXXXX" className="flex-1 border rounded-lg px-3 py-2" />
              <button type="button" onClick={() => runTest('sms')} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#041f1e] text-white font-bold"><Send className="w-3.5 h-3.5" />Send test</button>
            </div>
          </div>
        )}

        {tab === 'integrations_courier' && (
          <div className="space-y-5">
            <div className="border rounded-xl p-4 space-y-3 bg-slate-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <C k="steadfastEnabled" label="Steadfast Courier API" />
                <button type="button" onClick={() => runTest('steadfast')} className="px-3 py-1.5 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white font-bold cursor-pointer">Test Steadfast API</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><F k="steadfastApiKey" label="API Key" /><F k="steadfastSecretKey" label="Secret Key" type="password" /><F k="steadfastBaseUrl" label="Base URL" /></div>
            </div>
            <div className="border rounded-xl p-4 space-y-3 bg-slate-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <C k="pathaoEnabled" label="Pathao Courier API" />
                <button type="button" onClick={() => runTest('pathao')} className="px-3 py-1.5 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white font-bold cursor-pointer">Test Pathao Auth</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><F k="pathaoClientId" label="Client ID" /><F k="pathaoClientSecret" label="Client Secret" type="password" /><F k="pathaoUsername" label="Username" /><F k="pathaoPassword" label="Password" type="password" /><F k="pathaoStoreId" label="Store ID" /><F k="pathaoBaseUrl" label="Base URL" /></div>
            </div>
            <div className="border rounded-xl p-4 space-y-3 bg-slate-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <C k="redxEnabled" label="RedX Courier API" />
                <button type="button" onClick={() => runTest('redx')} className="px-3 py-1.5 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white font-bold cursor-pointer">Test RedX API</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F k="redxApiKey" label="API Access Token" type="password" /><F k="redxBaseUrl" label="Base URL" /></div>
            </div>
            <div className="border rounded-xl p-4 space-y-3 bg-slate-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <C k="bdcourierEnabled" label="BD Courier Fraud Check API" />
                <div className="flex items-center gap-2">
                  <input value={testTarget} onChange={(e) => setTestTarget(e.target.value)} placeholder="Test phone (01XXXXXXXXX)" className="border rounded-lg px-2.5 py-1.5 bg-white text-xs w-44" />
                  <button type="button" onClick={() => runTest('bdcourier')} className="px-3 py-1.5 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white font-bold cursor-pointer">Test BD Courier API</button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F k="bdcourierApiKey" label="API Key" type="password" /><F k="bdcourierBaseUrl" label="Base URL" /></div>
            </div>
          </div>
        )}

        {tab === 'integrations_meta' && (
          <div className="space-y-4 max-w-xl">
            <F k="capiToken" label="Meta Conversions API (CAPI) Access Token" />
            <C k="recaptchaEnabled" label="Enable Google reCAPTCHA" />
            <div className="grid grid-cols-2 gap-3"><F k="version" label="Version (v2 / v3)" /><F k="scoreThreshold" label="Score Threshold" type="number" /></div>
            <F k="siteKey" label="Site Key" />
            <F k="secretKey" label="Secret Key" type="password" />
          </div>
        )}

        {tab === 'integrations_webhooks' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <C k="webhooksEnabled" label="Enable Outbound Webhooks" />
              <div className="flex gap-2">
                <button type="button" onClick={() => setField('endpoints', [...(cur.endpoints || []), { id: `ep-${Date.now()}`, label: 'New Endpoint', url: '', events: ['order.created'], active: true }])} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 font-bold"><Plus className="w-3.5 h-3.5" />Add endpoint</button>
                <button type="button" onClick={() => runTest('webhook')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#041f1e] text-white font-bold"><Send className="w-3.5 h-3.5" />Send test event</button>
              </div>
            </div>
            <F k="webhookSecret" label="HMAC Signing Secret" />
            <div className="space-y-3">
              {(cur.endpoints || []).map((ep: any, idx: number) => (
                <div key={ep.id || idx} className="border rounded-xl p-4 bg-slate-50 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input value={ep.label} onChange={(e) => { const n = [...cur.endpoints]; n[idx] = { ...ep, label: e.target.value }; setField('endpoints', n); }} placeholder="Label" className="border rounded px-2.5 py-1.5 bg-white" />
                    <input value={ep.url} onChange={(e) => { const n = [...cur.endpoints]; n[idx] = { ...ep, url: e.target.value }; setField('endpoints', n); }} placeholder="https://..." className="sm:col-span-2 border rounded px-2.5 py-1.5 bg-white" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-3">
                      {['order.created', 'order.updated', 'order.dispatched', 'product.updated', 'stock.low'].map((ev) => (
                        <label key={ev} className="flex items-center gap-1"><input type="checkbox" checked={(ep.events || []).includes(ev)} onChange={(e) => { const nextEvs = e.target.checked ? [...(ep.events || []), ev] : (ep.events || []).filter((x: string) => x !== ev); const n = [...cur.endpoints]; n[idx] = { ...ep, events: nextEvs }; setField('endpoints', n); }} /> {ev}</label>
                      ))}
                    </div>
                    <button type="button" onClick={() => setField('endpoints', cur.endpoints.filter((_: any, i: number) => i !== idx))} className="text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-[#f48721] text-white font-bold text-sm">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
