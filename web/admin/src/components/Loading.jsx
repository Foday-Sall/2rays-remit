import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from './Empty';

const Waiting = () => (
  <div role="status" aria-label="Loading" className="grid gap-3">
    <Skeleton className="h-[90px]" /><Skeleton className="h-32" /><Skeleton className="h-32" />
  </div>
);

// Shows a placeholder until every query has data, and a way to try again when one fails.
export function Loading({ queries, children }) {
  if (queries.every((q) => q.data !== undefined)) return children(...queries.map((q) => q.data));
  const failed = queries.find((q) => q.isError);
  if (!failed) return <Waiting />;
  return <Empty><p>{failed.error.message}</p><Button variant="secondary" className="mt-3" onClick={() => queries.forEach((q) => q.refetch())}>Try again</Button></Empty>;
}
