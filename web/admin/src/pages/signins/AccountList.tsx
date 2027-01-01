import { useQuery } from '@tanstack/react-query';
import { EmptyCard } from '@/components/EmptyState';
import { Loading } from '@/components/Loading';
import { Pager } from '@/components/Pager';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCursor } from '@/hooks/useCursor';
import { accounts } from '@/lib/queries';
import { AccountLine } from './AccountLine';

const NONE: Record<string, string> = { open: 'Nobody is signed in', banned: 'Nobody is banned' };

export function AccountList({ only, q }: { only: string; q: string }) {
  const cursor = useCursor();
  const list = useQuery(accounts(only, q, cursor.after));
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
                      {['Person', 'Now', 'Signs in with', 'Browser or app', 'Last sign-in'].map((h) => <TableHead key={h} className="text-muted-foreground">{h}</TableHead>)}
                      <TableHead><span className="sr-only">Open</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>{rows.map((a) => <AccountLine key={a.id} a={a} />)}</TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : <EmptyCard icon={only === 'banned' ? 'lock' : 'customers'} text={NONE[only] ?? 'No accounts found'} />}
          <Pager cursor={cursor} rows={rows} id={(a) => a.id} />
        </>
      )}
    </Loading>
  );
}
