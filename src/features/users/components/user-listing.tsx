import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { searchParamsCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { usersQueryOptions } from '../api/queries';
import { UserStats } from './user-stats';
import { UsersTable, UsersTableSkeleton } from './users-table';

export default async function UserListingPage() {
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('name');
  const pageLimit = searchParamsCache.get('perPage');
  const roles = searchParamsCache.get('role');
  const sort = searchParamsCache.get('sort');

  const filters = {
    page,
    limit: pageLimit,
    ...(search && { search }),
    ...(roles && { roles }),
    ...(sort && { sort })
  };

  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(usersQueryOptions(filters));

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <Suspense
        fallback={
          <div className='mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className='bg-muted h-24 animate-pulse rounded-xl' />
            ))}
          </div>
        }
      >
        <UserStats />
      </Suspense>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={<UsersTableSkeleton />}>
          <UsersTable />
        </Suspense>
      </HydrationBoundary>
    </div>
  );
}
