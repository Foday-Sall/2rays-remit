import { useQuery } from '@tanstack/react-query';
import { EmptyCard } from '@/components/EmptyState';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCursor } from '@/hooks/useCursor';
import { openSessions } from '@/lib/queries';
import { SessionLine } from './SessionLine';

// Every phone and browser signed in now, whoever it belongs to.
export function SessionList() {
  const cursor = useCursor();
  const list = useQuery(openSessions(cursor.after));
  return (
    <Loading queries={[list]}>
      {(rows) => (
        <>
          {rows.length ? (
            <Card className="py-2 md:py-3">
              <CardContent className="px-2 md:px-4">
                <Table>
                  <TableHeader className="max-md:hidden">
                    <TableRow className="hover:bg-transparent">
                      {['Person', 'Browser or app', 'Signed in', 'Last active', 'IP address'].map((h) => <TableHead key={h} className="text-muted-foreground">{h}</TableHead>)}
                      <TableHead><span className="sr-only">Sign out</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>{rows.map((s) => <SessionLine key={s.id} s={s} />)}</TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : <EmptyCard icon="phone" text="Nobody is signed in" />}
          <Pager cursor={cursor} rows={rows} id={(s) => s.id} />
        </>
      )}
    </Loading>
  );
}
