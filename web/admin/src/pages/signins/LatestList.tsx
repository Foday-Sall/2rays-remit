import { useQuery } from '@tanstack/react-query';
import { EmptyCard } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { PersonItem } from '@/components/PersonItem';
import { Tag } from '@/components/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { useCursor } from '@/hooks/useCursor';
import { go } from '@/hooks/useRoute';
import { refusedWhy } from '@/lib/device';
import { when } from '@/lib/format';
import { latestSignIns } from '@/lib/queries';
import { Device } from './Device';
import { Method } from './Method';

// Every sign-in, or every refused one, newest first.
export function LatestList({ refused = false }: { refused?: boolean }) {
  const cursor = useCursor();
  const list = useQuery(latestSignIns(refused, cursor.after));
  return (
    <Loading queries={[list]}>
      {(rows) => (
        <>
          {rows.length ? (
            <Card className="py-3">
              <CardContent className="px-3 md:px-4">
                <ItemList>
                  {rows.map((r) => (
                    <PersonItem key={r.id} name={r.name || r.email} note={<span className="flex flex-wrap gap-x-3 gap-y-1"><Method id={r.method} /><Device agent={r.user_agent} />{refused && r.ip}</span>} onOpen={() => go('signins', r.user_id)}>
                      <span className="text-right text-sm text-muted-foreground max-md:w-24">{r.refused && <Tag tone="red" className="mb-1">{refusedWhy(r.refused)}</Tag>}<span className="block">{when(r.at)}</span></span>
                    </PersonItem>
                  ))}
                </ItemList>
              </CardContent>
            </Card>
          ) : <EmptyCard icon={refused ? 'shield' : 'clock'} text={refused ? 'No failed sign-ins' : 'No sign-ins yet'} />}
          <Pager cursor={cursor} rows={rows} id={(r) => String(r.id)} />
        </>
      )}
    </Loading>
  );
}
