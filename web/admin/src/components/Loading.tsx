import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from './Empty';
import type { ReactNode } from 'react';

const Waiting = () => (
  <div role="status" aria-label="Loading" className="grid gap-3">
    <Skeleton className="h-[90px]" /><Skeleton className="h-32" /><Skeleton className="h-32" />
  </div>
);

// Shows a placeholder until every query has data, and a way to try again when one fails.
type Query = { data: unknown; isError: boolean; error: Error | null; refetch: () => unknown };
type Data<Q extends Query[]> = { [K in keyof Q]: Exclude<Q[K]['data'], undefined> };

export function Loading<Q extends Query[]>({ queries, children }: { queries: [...Q]; children: (...data: Data<Q>) => ReactNode }) {
  if (queries.every((q) => q.data !== undefined)) return children(...(queries.map((q) => q.data) as Data<Q>));
  const failed = queries.find((q) => q.isError);
  if (!failed) return <Waiting />;
  return <Empty><p>{failed.error?.message}</p><Button variant="secondary" className="mt-3" onClick={() => queries.forEach((q) => q.refetch())}>Try again</Button></Empty>;
}
