import { useQuery } from '@tanstack/react-query';
import { Empty } from '@/components/Empty';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { Card } from '@/components/ui/card';
import { useCursor } from '@/hooks/useCursor';
import { DONE, noteOf, ON_TRANSFER } from '@/lib/changes';
import { ref, when } from '@/lib/format';
import { audit } from '@/lib/queries';

export function Activity() {
  const cursor = useCursor();
  const list = useQuery(audit(cursor.after));
  return (
    <Loading queries={[list]}>
      {(rows) => (
        <>
          {rows.length ? rows.map((a) => (
            <Card key={a.id}>
              <b>{DONE[a.action]?.[0] || a.action}</b>
              <p className="text-sm text-muted-foreground">{[a.name || (ON_TRANSFER.includes(a.action) && ref(a.target)), noteOf(a)].filter(Boolean).join(' · ')}</p>
              <p className="text-sm text-muted-foreground">{a.admin_email} · {when(a.created_at)}</p>
            </Card>
          )) : <Empty>Nothing yet.</Empty>}
          <Pager cursor={cursor} rows={rows} id={(a) => String(a.id)} />
        </>
      )}
    </Loading>
  );
}
