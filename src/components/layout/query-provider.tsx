'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import type * as React from 'react';

export default function QueryProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === 'development' ? <Devtools /> : null}
    </QueryClientProvider>
  );
}

function Devtools() {
  // Lazy-load so production never pays for this chunk
  const { ReactQueryDevtools } =
    require('@tanstack/react-query-devtools') as typeof import('@tanstack/react-query-devtools');
  return <ReactQueryDevtools initialIsOpen={false} buttonPosition='bottom-left' />;
}
