import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { Empty } from '@/components/Empty';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { useCursor } from '@/hooks/useCursor';
import { ids, summary } from '@/lib/queries';
import { IdCard } from './IdCard';
import type { PageProps } from '..';

export function Ids({ route }: PageProps) {
  const [status, setStatus] = useState(route.filter || 'pending');
  const cursor = useCursor();
  const list = useQuery(ids(status, cursor.after));
  const s = useQuery(summary()).data;
  return (
    <>
      <Chips label="Which IDs" choices={[['pending', 'To review', s?.ids], ['approved', 'Verified'], ['rejected', 'Rejected']]} value={status} onPick={(v) => { setStatus(v); cursor.reset(); }} />
      <Loading queries={[list]}>
        {(rows) => (
          <>
            {rows.length ? rows.map((k) => <IdCard key={k.user_id} k={k} />) : <Empty>{status === 'pending' ? 'Nothing to review.' : 'None yet.'}</Empty>}
            <Pager cursor={cursor} rows={rows} id={(k) => k.user_id} />
          </>
        )}
      </Loading>
    </>
  );
}
