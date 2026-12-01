import { redirect } from 'next/navigation';
import { requireAdminUser } from '../../lib/auth';
import AdminPanel from './admin-panel';

export const metadata = {
  title: 'Admin Panel — Syed Bilal Portfolio',
  robots: { index: false, follow: false }
};

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const admin = await requireAdminUser();
  if (!admin) {
    redirect('/admin/login');
  }
  return <AdminPanel initialEmail={admin.email} />;
}
