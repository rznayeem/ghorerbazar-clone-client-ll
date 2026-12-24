'use client';

import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { clientApi } from '@/lib/api';

export default function ContactUsForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const res = await clientApi('/contact', {
      method: 'POST',
      body: JSON.stringify({ name, phone, email, message }),
    });
    setSending(false);
    if (res.success) {
      toast.success(res.message || 'Message sent!');
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } else {
      toast.error(res.message || 'Failed to send message');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="text-lg font-bold text-[#041f1e]">Send Us a Message</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your Name *"
          className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#f48721]"
        />
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone Number *"
          className="border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#f48721]"
        />
      </div>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email Address"
        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#f48721]"
      />
      <textarea
        required
        rows={4}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="How can we help you? *"
        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#f48721]"
      />
      <button
        type="submit"
        disabled={sending}
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#f48721] hover:bg-[#dd7312] text-white font-bold text-sm"
      >
        <Send className="w-4 h-4" />
        <span>{sending ? 'Sending...' : 'Send Message'}</span>
      </button>
    </form>
  );
}
