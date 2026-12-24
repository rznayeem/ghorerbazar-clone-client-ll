import React from 'react';
import { redirect } from 'next/navigation';
import { verifyAdminAuth } from '@/lib/verify-admin-auth';
import AdminShell from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await verifyAdminAuth();
  if (auth.status === 'unauthenticated') {
    redirect('/admin/login');
  }
  if (auth.status === 'forbidden') {
    redirect('/?error=unauthorized_admin');
  }

  return <AdminShell user={auth.user}>{children}</AdminShell>;
}
