import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { EmptyCard } from '@/components/EmptyState';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { useCursor } from '@/hooks/useCursor';
import { summary, transfers } from '@/lib/queries';
import { TransferCard } from './TransferCard';
import type { PageProps } from '..';
import type { IconName } from '@/components/Icon';

export function Transfers({ route }: PageProps) {
  const [status, setStatus] = useState(route.filter);
  const cursor = useCursor();
  const list = useQuery(transfers(status, route.q, cursor.after));
  const s = useQuery(summary()).data;
  const choices: [string, string, number?, IconName?][] = [['', 'All paid', undefined, 'overview'], ['PAID', 'Waiting', s?.waiting, 'clock'], ['PAYOUT_PENDING', 'Sending', s?.sending, 'send'],
    ['DELIVERED', 'Completed', undefined, 'done'], ['PAYOUT_FAILED', 'Refunding', s?.refunding, 'refund'], ['REFUNDED', 'Refunded', undefined, 'cash']];
  return (
    <>
      <Chips label="Status" choices={choices} value={status} onPick={(v) => { setStatus(v); cursor.reset(); }} />
      <Loading queries={[list]}>
        {(rows) => (
          <>
            {rows.length ? rows.map((t) => <TransferCard key={t.id} t={t} />) : <EmptyCard icon="transfers" text="No transfers here" />}
            <Pager cursor={cursor} rows={rows} id={(t) => t.id} />
          </>
        )}
      </Loading>
    </>
  );
}
