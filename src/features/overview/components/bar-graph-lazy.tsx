'use client';

import dynamic from 'next/dynamic';
import { BarGraphSkeleton } from './bar-graph-skeleton';

export const BarGraphLazy = dynamic(() => import('./bar-graph').then((m) => m.BarGraph), {
  loading: () => <BarGraphSkeleton />,
  ssr: false
});
