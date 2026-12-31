import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { EmptyCard } from '@/components/EmptyState';
import { Loading } from '@/components/Loading';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { payments } from '@/lib/queries';
import { PaymentCard } from './PaymentCard';

export function PaymentList({ start }: { start: string }) {
  const [filter, setFilter] = useState(start);
  const list = useInfiniteQuery(payments(filter));
  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <h2 className="flex-1 text-lg font-semibold">Payments</h2>
        <Chips label="Which payments" choices={[['', 'All'], ['succeeded', 'Paid'], ['failed', 'Failed'], ['refunded', 'Refunded'], ['disputed', 'Disputed']]} value={filter} onPick={setFilter} />
      </div>
      <Loading queries={[list]}>
        {({ pages }) => {
          const rows = pages.flatMap((page) => page.payments);
          return rows.length ? rows.map((p) => <PaymentCard key={p.id} p={p} />) : <EmptyCard text="No payments here" />;
        }}
      </Loading>
      {list.hasNextPage && <Button variant="card" className="self-center justify-self-center" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage && <Spinner />}Show more</Button>}
    </>
  );
}
