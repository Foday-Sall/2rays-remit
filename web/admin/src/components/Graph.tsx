import { lazy, Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import type { BarsProps } from './BarChart';

// The chart library is big, so it loads on its own and never holds up the page.
const load = () => import('./BarChart');
load();
const BarChart = lazy(load);

export const Graph = ({ height = 262, ...props }: BarsProps) => (
  <Suspense fallback={<Skeleton className="mt-4 bg-secondary" style={{ height }} />}>
    <BarChart height={height} {...props} />
  </Suspense>
);
