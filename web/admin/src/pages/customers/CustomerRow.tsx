import { ChevronRight } from 'lucide-react';
import { Face } from '@/components/Face';
import { Meter } from '@/components/Meter';
import { Standing } from '@/components/Standing';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { go } from '@/hooks/useRoute';
import { whole } from '@/lib/format';
import { customer, queryClient } from '@/lib/queries';
import type { CustomerRow as Row, Pricing } from '@/lib/types';

const WIDE = 'max-md:hidden';

// The whole row opens the customer. The button is there for the keyboard.
export function CustomerRow({ c, price }: { c: Row; price: Pricing }) {
  const monthly = Number(c.monthly_usd ?? price.monthlyUsd), used = Number(c.month_cents) / 100;
  const sent = (
    <>
      <b>{whole(used)}</b><span className="text-muted-foreground"> of {whole(monthly)}</span>
      <Meter className="mt-1.5" part={used / monthly} hot={used >= monthly * 0.9} />
    </>
  );
  return (
    <TableRow onClick={() => go('customer', c.id)} onPointerEnter={() => queryClient.prefetchQuery(customer(c.id))} className="cursor-pointer">
      <TableCell className="py-3 whitespace-normal">
        <Button variant="ghost" className="h-auto w-full justify-start gap-3 rounded-xl p-0 text-left whitespace-normal hover:bg-transparent has-[>svg]:px-0">
          <Face name={c.name || c.email} />
          <span className="min-w-0"><b className="block break-words">{c.name || c.email}</b><span className="block text-sm font-normal break-all text-muted-foreground">{c.email}</span></span>
        </Button>
        <div className="mt-2.5 md:hidden">{sent}</div>
      </TableCell>
      <TableCell className="max-md:align-top max-md:pt-4 max-md:text-right"><Standing c={c} monthly={monthly} /></TableCell>
      <TableCell className={`${WIDE} w-[26%]`}>{sent}</TableCell>
      <TableCell className={WIDE}>{c.transfers}</TableCell>
      <TableCell className={WIDE}>{c.last_sent ? new Date(c.last_sent).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Never'}</TableCell>
      <TableCell className={WIDE}><ChevronRight className="size-4 opacity-50" /></TableCell>
    </TableRow>
  );
}
