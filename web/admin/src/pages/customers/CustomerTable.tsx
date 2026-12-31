import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { CustomerRow as Row, Pricing } from '@/lib/types';
import { CustomerRow } from './CustomerRow';

export const CustomerTable = ({ rows, price }: { rows: Row[]; price: Pricing }) => (
  <Card className="py-2 md:py-3">
    <CardContent className="px-2 md:px-4">
      <Table>
        <TableHeader className="max-md:hidden">
          <TableRow className="hover:bg-transparent">
            {['Customer', 'Status', 'Sent in 30 days', 'Transfers', 'Last sent'].map((h) => <TableHead key={h} className="text-muted-foreground">{h}</TableHead>)}
            <TableHead><span className="sr-only">Open</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{rows.map((c) => <CustomerRow key={c.id} c={c} price={price} />)}</TableBody>
      </Table>
    </CardContent>
  </Card>
);
