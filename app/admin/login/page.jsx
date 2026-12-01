import { redirect } from 'next/navigation';
import { requireAdminUser } from '../../../lib/auth';
import LoginForm from './login-form';

export const metadata = {
  title: 'Sign In — Admin Panel',
  robots: { index: false, follow: false }
};

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const admin = await requireAdminUser();
  if (admin) redirect('/admin');
  return <LoginForm />;
}
