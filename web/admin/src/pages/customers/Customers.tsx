import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { Empty } from '@/components/Empty';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { Card } from '@/components/ui/card';
import { useCursor } from '@/hooks/useCursor';
import { customers, pricing, summary } from '@/lib/queries';
import { COLUMNS, CustomerRow } from './CustomerRow';
import type { PageProps } from '..';

export function Customers({ route }: PageProps) {
  const [only, setOnly] = useState(route.filter);
  const cursor = useCursor();
  const list = useQuery(customers(only, route.q, cursor.after)), all = useQuery(pricing());
  const s = useQuery(summary()).data;
  return (
    <>
      <Chips label="Which customers" choices={[['', 'All', s?.customers], ['ids', 'ID to review', s?.ids], ['limits', 'Own limits', s?.own_limits], ['stopped', 'Stopped', s?.stopped]]} value={only} onPick={(v) => { setOnly(v); cursor.reset(); }} />
      <Loading queries={[list, all]}>
        {(rows, price) => (
          <>
            {rows.length ? (
              <Card className="divide-y px-4 py-1 md:px-6 md:py-1">
                <div className={`${COLUMNS} hidden py-3.5 text-[13px] text-muted-foreground md:grid`}>
                  {['Customer', 'Status', 'Sent in 30 days', 'Transfers', 'Last sent', ''].map((h) => <span key={h}>{h}</span>)}
                </div>
                {rows.map((c) => <CustomerRow key={c.id} c={c} price={price} />)}
              </Card>
            ) : <Empty>No customers found.</Empty>}
            <Pager cursor={cursor} rows={rows} id={(c) => c.id} />
          </>
        )}
      </Loading>
    </>
  );
}
