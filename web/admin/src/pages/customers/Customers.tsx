import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { EmptyCard } from '@/components/EmptyState';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { useCursor } from '@/hooks/useCursor';
import { customers, pricing, summary } from '@/lib/queries';
import { CustomerTable } from './CustomerTable';
import type { PageProps } from '..';

export function Customers({ route }: PageProps) {
  const [only, setOnly] = useState(route.filter);
  const cursor = useCursor();
  const list = useQuery(customers(only, route.q, cursor.after)), all = useQuery(pricing());
  const s = useQuery(summary()).data;
  return (
    <>
      <Chips label="Which customers" choices={[['', 'All', s?.customers, 'customers'], ['ids', 'ID to review', s?.ids, 'ids'], ['limits', 'Own limits', s?.own_limits, 'gauge'], ['stopped', 'Stopped', s?.stopped, 'stop']]} value={only} onPick={(v) => { setOnly(v); cursor.reset(); }} />
      <Loading queries={[list, all]}>
        {(rows, price) => (
          <>
            {rows.length ? <CustomerTable rows={rows} price={price} /> : <EmptyCard icon="customers" text="No customers found" />}
            <Pager cursor={cursor} rows={rows} id={(c) => c.id} />
          </>
        )}
      </Loading>
    </>
  );
}
