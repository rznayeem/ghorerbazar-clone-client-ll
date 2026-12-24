'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer, RefreshCw, ShieldAlert, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

export default function AdminOrderViewPage() {
  const params = useParams();
  const id = String(params.id);
  const [order, setOrder] = useState<any | null>(null);
  const [invoiceCfg, setInvoiceCfg] = useState<any>({});
  const [status, setStatus] = useState('PENDING');
  const [paymentStatus, setPaymentStatus] = useState('UNPAID');
  const [note, setNote] = useState('');
  const [courier, setCourier] = useState('STEADFAST');
  const [manualTracking, setManualTracking] = useState('');
  const [manualConsignment, setManualConsignment] = useState('');
  const [syncingCourier, setSyncingCourier] = useState(false);

  const load = async () => {
    const [oRes, sRes] = await Promise.all([
      clientApi(`/orders/${id}`),
      clientApi<Record<string, any>>('/settings/public'),
    ]);
    if (oRes.success && oRes.data) {
      setOrder(oRes.data);
      setStatus(oRes.data.status);
      setPaymentStatus(oRes.data.payment?.status || 'UNPAID');
      setNote(oRes.data.internalNote || '');
      setCourier(oRes.data.courier?.provider || 'STEADFAST');
    }
    if (sRes.success && sRes.data?.invoice) setInvoiceCfg(sRes.data.invoice);
  };

  useEffect(() => { void load(); }, [id]);

  if (!order) return <div className="p-8 text-sm text-slate-500">Loading order &amp; invoice...</div>;

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await clientApi(`/orders/${order._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, paymentStatus, internalNote: note }),
    });
    if (res.success) {
      toast.success('Order updated');
      await load();
    } else toast.error(res.message);
  };

  const handleDispatch = async () => {
    const res = await clientApi(`/orders/${order._id}/dispatch`, {
      method: 'POST',
      body: JSON.stringify({
        courier,
        ...(courier === 'MANUAL' ? { trackingCode: manualTracking, consignmentId: manualConsignment } : {}),
      }),
    });
    if (res.success) {
      toast.success(res.message || 'Dispatched to courier');
      await load();
    } else toast.error(res.message || 'Courier dispatch failed');
  };

  const handleSyncCourier = async () => {
    setSyncingCourier(true);
    const res = await clientApi(`/orders/${order._id}/sync-courier`, { method: 'POST' });
    setSyncingCourier(false);
    if (res.success) {
      toast.success(res.message || 'Courier status synced');
      await load();
    } else {
      toast.error(res.message || 'Could not sync courier status');
    }
  };

  const handleCheckFraud = async () => {
    const res = await clientApi(`/orders/${order._id}/check-fraud`, { method: 'POST' });
    if (res.success) {
      setOrder({ ...order, fraudCheck: res.data });
      toast.success(
        res.data?.source === 'BDCOURIER_LIVE'
          ? 'Live BDCourier ratio refreshed'
          : res.data?.source === 'BDCOURIER_ERROR'
            ? `BDCourier error: ${res.data?.externalError || 'API failure'}`
            : 'Refreshed using local store history (configure BDCourier API for nationwide data)',
      );
    } else {
      toast.error(res.message || 'Fraud check failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <Link href="/admin/orders" className="p-2 rounded-lg bg-white border border-[#e7eaf0] hover:border-[#f48721]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#0f172a]">Order {order.orderId}</h1>
            <p className="text-xs text-[#64748b]">Invoice {order.invoiceNumber} · Placed {new Date(order.createdAt).toLocaleString()}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white text-xs font-bold"
        >
          <Printer className="w-4 h-4" />
          <span>Print A4 Invoice</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Printable A4 Bangla/English Invoice Sheet (Exact match to gorerbazar.themedokan.shop/admin/order-view) */}
        <div className="lg:col-span-8 bg-white border border-[#e7eaf0] rounded-2xl p-6 sm:p-8 shadow-xs invoice-sheet space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 pb-5" style={{ borderColor: invoiceCfg.accentColor || '#f48721' }}>
            <div className="space-y-1">
              {invoiceCfg.showLogo !== false && (
                <img src={invoiceCfg.invoiceLogoUrl || '/media/company_logo_qJaKf1768887846.png'} alt="Logo" className="h-10 w-auto object-contain mb-2" />
              )}
              <h2 className="text-xl font-extrabold text-[#0f172a]">{invoiceCfg.companyName || 'Ghorer Bazar'}</h2>
              <p className="text-xs text-slate-600">{invoiceCfg.address || 'Rampura, Dhaka, Bangladesh'}</p>
              <p className="text-xs text-slate-600">{invoiceCfg.invPhone || '+8809642922922'} · {invoiceCfg.invEmail || 'contact@ghorerbazar.com'}</p>
            </div>
            <div className="text-right">
              <h1 className="text-3xl font-extrabold uppercase tracking-wide" style={{ color: invoiceCfg.accentColor || '#f48721' }}>
                Invoice
              </h1>
              <p className="text-xs font-bold text-slate-700 mt-1">Invoice #: {order.invoiceNumber}</p>
              <p className="text-xs text-slate-500">Order ID: {order.orderId}</p>
              <p className="text-xs text-slate-500">Date: {new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 rounded-xl p-4">
            <div className="space-y-0.5">
              <p className="font-bold uppercase text-slate-400">Bill / Ship To</p>
              <p className="font-extrabold text-sm text-[#0f172a]">{order.customer?.name}</p>
              <p>{order.customer?.phone}</p>
              <p>{order.customer?.address}</p>
              <p>{order.customer?.thana ? `${order.customer.thana}, ` : ''}{order.customer?.district}</p>
            </div>
            <div className="space-y-0.5 sm:text-right">
              <p className="font-bold uppercase text-slate-400">Payment &amp; Shipping</p>
              <p>Method: <strong>{order.payment?.method}</strong></p>
              <p>Payment Status: <strong>{order.payment?.status}</strong></p>
              {order.payment?.transactionId && (
                <p>TrxID: <strong className="font-mono">{order.payment.transactionId}</strong>{order.payment.senderPhone ? ` (${order.payment.senderPhone})` : ''}</p>
              )}
              <p>Order Status: <strong>{order.status}</strong></p>
              {order.courier?.trackingCode && (
                <p>Courier: <strong>{order.courier.provider} ({order.courier.trackingCode})</strong></p>
              )}
            </div>
          </div>

          {/* Exact Bangla Invoice Table Columns: পণ্য, একক মূল্য, পরিমাণ, মোট */}
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-200 text-xs text-slate-600">
                <th className="py-2.5">পণ্য (Product)</th>
                <th className="py-2.5 text-right">একক মূল্য</th>
                <th className="py-2.5 text-center">পরিমাণ</th>
                <th className="py-2.5 text-right">মোট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(order.items || []).map((it: any, i: number) => (
                <tr key={i}>
                  <td className="py-3 font-semibold text-[#0f172a]">
                    {it.title}
                    {it.variation && <span className="block text-xs text-slate-500">{it.variation}</span>}
                  </td>
                  <td className="py-3 text-right">{formatBDT(it.unitPrice, true)}</td>
                  <td className="py-3 text-center font-bold">{it.quantity}</td>
                  <td className="py-3 text-right font-bold">{formatBDT(it.unitPrice * it.quantity, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-1.5 text-sm border-t border-slate-200 pt-3">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatBDT(order.financials?.subtotal, true)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Delivery</span><span>{formatBDT(order.financials?.deliveryCharge, true)}</span></div>
              {(order.financials?.discount || 0) > 0 && (
                <div className="flex justify-between text-emerald-600"><span>Discount</span><span>−{formatBDT(order.financials.discount, true)}</span></div>
              )}
              <div className="flex justify-between font-extrabold text-base text-[#0f172a] border-t border-slate-200 pt-2">
                <span>Total</span>
                <span style={{ color: invoiceCfg.accentColor || '#f48721' }}>{formatBDT(order.financials?.total, true)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500"><span>Paid</span><span>{formatBDT(order.financials?.paidAmount, true)}</span></div>
              <div className="flex justify-between text-xs font-bold text-slate-700"><span>Due (COD)</span><span>{formatBDT(order.financials?.dueAmount, true)}</span></div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 flex items-end justify-between text-xs text-slate-500">
            <p className="max-w-md">{invoiceCfg.footerText || 'ধন্যবাদ! ঘরের বাজারের সাথে থাকার জন্য কৃতজ্ঞতা।'}</p>
            {invoiceCfg.showSignature !== false && (
              <div className="text-center">
                <div className="w-32 border-b border-slate-400 mb-1" />
                <p>Authorized Signature</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Controls: Fraud Ratio, Status Update, Courier Dispatch */}
        <div className="lg:col-span-4 space-y-5 no-print">
          {/* Courier Fraud Check */}
          <div className="bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-1.5"><ShieldAlert className="w-4 h-4 text-[#f48721]" />Courier Ratio</h3>
              <button type="button" onClick={handleCheckFraud} className="px-2.5 py-1 rounded bg-slate-100 hover:bg-[#f48721] hover:text-white font-bold">Check</button>
            </div>
            {order.fraudCheck ? (
              <div className="space-y-1.5">
                <p className={`text-lg font-extrabold ${
                  order.fraudCheck.riskLevel === 'SAFE'
                    ? 'text-emerald-600'
                    : order.fraudCheck.riskLevel === 'WARNING'
                      ? 'text-amber-600'
                      : order.fraudCheck.riskLevel === 'HIGH_RISK'
                        ? 'text-red-600'
                        : 'text-slate-600'
                }`}>
                  {order.fraudCheck.riskLevel === 'UNKNOWN'
                    ? 'No Completed History'
                    : `${order.fraudCheck.successRate}% Success (${order.fraudCheck.riskLevel})`}
                </p>
                <p className="text-slate-600">
                  Delivered: <strong>{order.fraudCheck.delivered}</strong> / Total: <strong>{order.fraudCheck.totalParcels}</strong> · Cancelled: <strong>{order.fraudCheck.cancelled}</strong>
                </p>
                <p className="text-[11px] text-slate-500">
                  Source:{' '}
                  <strong>
                    {order.fraudCheck.source === 'BDCOURIER_LIVE'
                      ? 'BDCourier Live API'
                      : order.fraudCheck.source === 'BDCOURIER_ERROR'
                        ? 'BDCourier Error (Local Only)'
                        : 'Local Store History'}
                  </strong>
                </p>
                {order.fraudCheck.externalError && (
                  <p className="text-[11px] text-red-600">{order.fraudCheck.externalError}</p>
                )}
                {order.fraudCheck.source !== 'BDCOURIER_LIVE' && (
                  <Link href="/admin/integrations" className="inline-block text-[11px] text-[#f48721] font-bold hover:underline">
                    Configure BDCourier API →
                  </Link>
                )}
              </div>
            ) : (
              <p className="text-slate-500">Click Check to inspect courier delivery history.</p>
            )}
          </div>

          {/* Update Status & Note */}
          <form onSubmit={handleUpdate} className="bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs">
            <h3 className="font-bold text-sm">Update Order</h3>
            <div>
              <label className="block font-bold mb-1">Order Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                {['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'RETURNED', 'CANCELLED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Payment Status</label>
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                {['UNPAID', 'PARTIAL', 'PAID', 'REFUNDED'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Internal Note</label>
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#f48721] text-white font-bold">
              Update order
            </button>
          </form>

          {/* Dispatch Courier */}
          <div className="bg-white border border-[#e7eaf0] rounded-xl p-5 space-y-3 text-xs">
            <h3 className="font-bold text-sm flex items-center gap-1.5"><Truck className="w-4 h-4 text-[#f48721]" />Courier Dispatch</h3>
            <select value={courier} onChange={(e) => setCourier(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
              <option value="STEADFAST">Steadfast Courier (Live API)</option>
              <option value="PATHAO">Pathao Courier (Live API)</option>
              <option value="REDX">RedX Delivery (Live API)</option>
              <option value="MANUAL">Manual Rider / Custom Tracking</option>
            </select>
            {courier === 'MANUAL' && (
              <div className="space-y-2">
                <input
                  value={manualTracking}
                  onChange={(e) => setManualTracking(e.target.value)}
                  placeholder="Optional Tracking Code"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
                <input
                  value={manualConsignment}
                  onChange={(e) => setManualConsignment(e.target.value)}
                  placeholder="Optional Rider / Consignment Ref"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
            )}
            <button type="button" onClick={handleDispatch} className="w-full py-2.5 rounded-lg bg-[#041f1e] hover:bg-[#f48721] text-white font-bold cursor-pointer">
              {order.courier?.isDispatched ? 'Re-Dispatch Order' : 'Dispatch Order'}
            </button>
            {order.courier?.isDispatched && (
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <p className="text-emerald-700 font-semibold">
                  {order.courier.provider}{order.courier.trackingCode ? ` · Tracking: ${order.courier.trackingCode}` : ''}{order.courier.consignmentId ? ` (CID: ${order.courier.consignmentId})` : ''}
                </p>
                {order.courier.courierStatus && (
                  <p className="text-slate-600">Courier Status: <strong className="uppercase">{order.courier.courierStatus}</strong></p>
                )}
                {order.courier.provider !== 'MANUAL' && (
                  <button
                    type="button"
                    disabled={syncingCourier}
                    onClick={handleSyncCourier}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-300 hover:border-[#f48721] font-bold text-slate-700 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingCourier ? 'animate-spin' : ''}`} />
                    <span>{syncingCourier ? 'Syncing...' : 'Sync Live Courier Status'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
