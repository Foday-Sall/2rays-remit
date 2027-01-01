import { lazy, Suspense, type ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import type { DonutProps } from './DonutChart';

const load = () => import('./DonutChart');
load();
const DonutChart = lazy(load);

// The circle, with each part named and counted under it, so colour is never the only clue.
export const Donut = ({ mark, ...props }: DonutProps & { mark?: (key: string) => ReactNode }) => (
  <div className="grid gap-4">
    <Suspense fallback={<Skeleton className="mx-auto size-[230px] rounded-full bg-secondary" />}><DonutChart {...props} /></Suspense>
    <ul className="grid gap-2.5">
      {props.slices.map((s) => (
        <li key={s.key} className="flex items-center gap-2.5">
          <i aria-hidden="true" className="size-3 flex-none rounded-full" style={{ background: s.fill }} />
          {mark?.(s.key)}
          <span className="flex-1">{s.label}</span>
          <b>{s.shown}</b>
        </li>
      ))}
    </ul>
  </div>
);
