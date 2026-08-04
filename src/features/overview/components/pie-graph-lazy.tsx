'use client';

import dynamic from 'next/dynamic';
import { PieGraphSkeleton } from './pie-graph-skeleton';

export const PieGraphLazy = dynamic(() => import('./pie-graph').then((m) => m.PieGraph), {
  loading: () => <PieGraphSkeleton />,
  ssr: false
});
