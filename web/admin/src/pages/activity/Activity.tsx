import { useQuery } from '@tanstack/react-query';
import { EmptyCard } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { Card, CardContent } from '@/components/ui/card';
import { useCursor } from '@/hooks/useCursor';
import { audit } from '@/lib/queries';
import { ActivityRow } from './ActivityRow';

export function Activity() {
  const cursor = useCursor();
  const list = useQuery(audit(cursor.after));
  return (
    <Loading queries={[list]}>
      {(rows) => (
        <>
          {rows.length ? <Card className="py-2 md:py-3"><CardContent className="px-3 md:px-4"><ItemList>{rows.map((a) => <ActivityRow key={a.id} a={a} />)}</ItemList></CardContent></Card> : <EmptyCard icon="activity" text="Nothing yet" />}
          <Pager cursor={cursor} rows={rows} id={(a) => String(a.id)} />
        </>
      )}
    </Loading>
  );
}
