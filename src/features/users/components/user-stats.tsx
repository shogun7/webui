'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { userKeys } from '../api/queries';

type Stats = {
  success: boolean;
  total: number;
  active: number;
  suspended: number;
  invited?: number;
  admins: number;
  users?: number;
};

export function UserStats() {
  const { data, isLoading, isError } = useQuery({
    queryKey: [...userKeys.all, 'stats'] as const,
    queryFn: () => apiClient<Stats>('/users/stats'),
    staleTime: 30_000
  });

  const cards = [
    {
      label: 'Total users',
      value: data?.total,
      hint: 'All accounts',
      Icon: Icons.user,
      accent: 'text-foreground'
    },
    {
      label: 'Active',
      value: data?.active,
      hint: 'Can sign in',
      Icon: Icons.check,
      accent: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      label: 'Suspended',
      value: data?.suspended,
      hint: 'Login blocked',
      Icon: Icons.lock,
      accent: 'text-destructive'
    },
    {
      label: 'Staff',
      value: data?.admins,
      hint: 'Admin + superadmin',
      Icon: Icons.badgeCheck,
      accent: 'text-blue-600 dark:text-blue-400'
    }
  ] as const;

  return (
    <div className='mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
      {cards.map(({ label, value, hint, Icon, accent }) => (
        <Card key={label} className='shadow-xs transition-shadow hover:shadow-sm'>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-muted-foreground text-sm font-medium'>{label}</CardTitle>
            <Icon className={cn('h-4 w-4', accent)} />
          </CardHeader>
          <CardContent>
            <div className={cn('text-2xl font-bold tabular-nums', accent)}>
              {isLoading ? '…' : isError ? '—' : (value ?? 0)}
            </div>
            <p className='text-muted-foreground mt-1 text-xs'>{hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
