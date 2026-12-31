import { useLivePricing } from '@app/services/send/pricing';
import { fmtUsd } from '@app/utils/money';
import { makeQuote } from '@app/utils/quote';
import { SMALL } from '@/components/Section';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const AMOUNTS = [50, 100, 200, 500];
const CELL = 'px-1 py-4 text-right tabular-nums first:text-left';

export default function CostTable() {
  const { pricing, status } = useLivePricing();
  if (!pricing) return <p role="status">{status === 'failed' ? 'We could not load today\'s prices. Please try again in a moment.' : 'Loading today\'s prices...'}</p>;
  const rows = AMOUNTS.map((usd) => makeQuote(usd, pricing)).filter((quote) => quote !== null);
  return (
    <>
      <Table className="text-base min-[480px]:text-lg">
        <TableHeader><TableRow>{['You send', 'Fee', 'You pay', 'They get'].map((name) => <TableHead key={name} className={`${CELL} py-2 text-[15px] font-normal text-muted-foreground`}>{name}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {rows.map((q) => (
            <TableRow key={q.sendUsd}>
              <TableCell className={`${CELL} font-bold`}>${q.sendUsd}</TableCell>
              <TableCell className={CELL}>{fmtUsd(q.feeUsd)}</TableCell>
              <TableCell className={CELL}>{fmtUsd(q.totalUsd)}</TableCell>
              <TableCell className={`${CELL} font-bold text-primary`}>D {q.receiveGmd.toLocaleString('en-US')}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className={`${SMALL} mt-3`}>$1 = D {pricing.rate} today. The rate can change until you pay.</p>
    </>
  );
}
