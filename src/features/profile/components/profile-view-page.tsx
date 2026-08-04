'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppAuth } from '@/hooks/use-app-auth';

export default function ProfileViewPage() {
  const { user, loading } = useAppAuth();

  if (loading) {
    return <p className='text-muted-foreground text-sm'>Loading profile…</p>;
  }

  if (!user) {
    return <p className='text-muted-foreground text-sm'>Not signed in.</p>;
  }

  return (
    <Card className='max-w-lg'>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Account stored in Cloudflare D1</CardDescription>
      </CardHeader>
      <CardContent className='space-y-3 text-sm'>
        <div className='grid grid-cols-3 gap-2'>
          <span className='text-muted-foreground'>Name</span>
          <span className='col-span-2 font-medium'>
            {user.first_name} {user.last_name}
          </span>
          <span className='text-muted-foreground'>Email</span>
          <span className='col-span-2 font-medium'>{user.email}</span>
          <span className='text-muted-foreground'>Role</span>
          <span className='col-span-2 font-medium'>{user.role}</span>
          <span className='text-muted-foreground'>Status</span>
          <span className='col-span-2 font-medium'>{user.status}</span>
        </div>
      </CardContent>
    </Card>
  );
}
