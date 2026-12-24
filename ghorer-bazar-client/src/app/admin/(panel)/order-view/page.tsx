import { redirect } from 'next/navigation';

export default async function AdminOrderViewRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  if (id && id.trim()) {
    redirect(`/admin/orders/${encodeURIComponent(id.trim())}`);
  }
  redirect('/admin/orders');
}
