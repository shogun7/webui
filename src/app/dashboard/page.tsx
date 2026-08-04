import { getServerSession } from '@/lib/auth/server';
import { redirect } from 'next/navigation';

export default async function Dashboard() {
  const session = await getServerSession();
  redirect(session ? '/dashboard/overview' : '/auth/sign-in');
}
