'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Ban, CheckCircle2, Mail, ShieldAlert, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';
import { formatBDT } from '@/lib/bdDistricts';

export default function AdminCustomersPage() {
  const [tab, setTab] = useState<'customers' | 'inquiries'>('customers');
  const [customers, setCustomers] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const loadCustomers = async (q = search) => {
    const sp = q.trim() ? `?search=${encodeURIComponent(q.trim())}` : '';
    const res = await clientApi<any[]>(`/customers${sp}`);
    if (res.success) setCustomers(res.data || []);
  };

  const loadInquiries = async () => {
    const res = await clientApi<any[]>('/contact');
    if (res.success) setInquiries(res.data || []);
  };

  useEffect(() => {
    void loadCustomers();
    void loadInquiries();
  }, []);

  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f172a]">Customers &amp; Inquiries</h1>
          <p className="text-xs text-[#64748b]">
            {customers.length} unique customers aggregated across storefront &amp; POS orders · {inquiries.length} contact form message(s)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'customers' ? 'bg-[#f48721] text-white' : 'bg-white border border-[#e7eaf0] text-slate-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Customer Directory ({customers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('inquiries')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'inquiries' ? 'bg-[#f48721] text-white' : 'bg-white border border-[#e7eaf0] text-slate-700'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Contact Inquiries ({inquiries.length})</span>
            {newInquiriesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px]">{newInquiriesCount}</span>
            )}
          </button>
        </div>
      </div>

      {tab === 'customers' ? (
        <>
          <form onSubmit={(e) => { e.preventDefault(); void loadCustomers(); }} className="flex gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone, district..." className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white w-64" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#f48721] text-white text-xs font-bold cursor-pointer">Search</button>
          </form>

          <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-[#64748b] uppercase">
                <tr>
                  <th className="px-4 py-3">Customer</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">District</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Total spent</th><th className="px-4 py-3">Last order</th><th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">No customers yet. Customers appear automatically as orders are placed.</td></tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.phone} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-[#0f172a]">
                        {c.name}
                        {c.isBlocked && <span className="ml-2 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px]">BLOCKED</span>}
                      </td>
                      <td className="px-4 py-3">{c.phone}</td>
                      <td className="px-4 py-3 text-slate-500">{c.email || '—'}</td>
                      <td className="px-4 py-3">{c.district}</td>
                      <td className="px-4 py-3 font-bold">{c.ordersCount}</td>
                      <td className="px-4 py-3 font-extrabold text-[#f48721]">{formatBDT(c.totalSpent)}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(c.lastOrderAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <Link href={`/admin/fraud-check?phone=${encodeURIComponent(c.phone)}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-[#041f1e] hover:text-white font-bold">
                          <ShieldAlert className="w-3 h-3" /> Fraud Check
                        </Link>
                        {!c.isBlocked && (
                          <button
                            type="button"
                            onClick={async () => {
                              await clientApi('/customers/blocked', { method: 'POST', body: JSON.stringify({ phone: c.phone, name: c.name, reason: 'Blocked from Customers list' }) });
                              toast.success(`Blocked ${c.phone}`);
                              await loadCustomers();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 text-red-600 hover:bg-red-600 hover:text-white font-bold cursor-pointer"
                          >
                            <Ban className="w-3 h-3" /> Block
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="bg-white border border-[#e7eaf0] rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[#64748b] uppercase">
              <tr>
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inquiries.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">No contact inquiries yet. Messages submitted on /page/contact-us appear here in real time.</td></tr>
              ) : (
                inquiries.map((inq) => (
                  <tr key={inq._id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-bold text-[#0f172a]">{inq.name}</p>
                      <p className="text-slate-600">{inq.phone}</p>
                      {inq.email && <p className="text-slate-400">{inq.email}</p>}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <p className="font-semibold text-slate-800">{inq.subject}</p>
                      <p className="text-slate-600 mt-0.5 whitespace-pre-wrap">{inq.message}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        inq.status === 'new' ? 'bg-orange-100 text-[#f48721]' : inq.status === 'replied' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {inq.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{new Date(inq.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {inq.status !== 'replied' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await clientApi(`/contact/${inq._id}`, { method: 'PATCH', body: JSON.stringify({ status: 'replied' }) });
                            if (res.success) { toast.success('Marked as replied'); await loadInquiries(); }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Mark Replied
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await clientApi(`/contact/${inq._id}`, { method: 'DELETE' });
                          if (res.success) { toast.success('Deleted inquiry'); await loadInquiries(); }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-50 text-red-600 hover:bg-red-600 hover:text-white font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
