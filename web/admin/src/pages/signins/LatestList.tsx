import { useQuery } from '@tanstack/react-query';
import { EmptyCard } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { PersonItem } from '@/components/PersonItem';
import { Card, CardContent } from '@/components/ui/card';
import { useCursor } from '@/hooks/useCursor';
import { go } from '@/hooks/useRoute';
import { deviceName, METHOD } from '@/lib/device';
import { when } from '@/lib/format';
import { latestSignIns } from '@/lib/queries';

// Every sign-in, newest first.
export function LatestList() {
  const cursor = useCursor();
  const list = useQuery(latestSignIns(cursor.after));
  return (
    <Loading queries={[list]}>
      {(rows) => (
        <>
          {rows.length ? (
            <Card className="py-3">
              <CardContent className="px-3 md:px-4">
                <ItemList>
                  {rows.map((r) => (
                    <PersonItem key={r.id} name={r.name || r.email} note={[METHOD[r.method], deviceName(r.user_agent)].filter(Boolean).join(', ')} onOpen={() => go('signins', r.user_id)}>
                      <span className="text-right text-sm text-muted-foreground max-md:w-20">{when(r.at)}</span>
                    </PersonItem>
                  ))}
                </ItemList>
              </CardContent>
            </Card>
          ) : <EmptyCard icon="clock" text="No sign-ins yet" />}
          <Pager cursor={cursor} rows={rows} id={(r) => String(r.id)} />
        </>
      )}
    </Loading>
  );
}
