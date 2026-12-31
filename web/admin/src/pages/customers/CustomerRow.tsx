import { ChevronRight } from 'lucide-react';
import { Face } from '@/components/Face';
import { Meter } from '@/components/Meter';
import { Standing } from '@/components/Standing';
import { go } from '@/hooks/useRoute';
import { whole } from '@/lib/format';
import { queryClient, customer } from '@/lib/queries';
import type { CustomerRow as Row, Pricing } from '@/lib/types';

export const COLUMNS = 'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1.5fr)_128px_minmax(0,1.2fr)_74px_74px_14px] items-center gap-x-4 gap-y-2.5';

export function CustomerRow({ c, price }: { c: Row; price: Pricing }) {
  const monthly = Number(c.monthly_usd ?? price.monthlyUsd), used = Number(c.month_cents) / 100;
  return (
    <button type="button" onClick={() => go('customer', c.id)} onPointerEnter={() => queryClient.prefetchQuery(customer(c.id))} className={`${COLUMNS} group grid w-full py-3.5 text-left`}>
      <span className="flex min-w-0 items-center gap-3">
        <Face name={c.name || c.email} />
        <span className="min-w-0"><b className="block break-words group-hover:underline">{c.name || c.email}</b><span className="block text-sm break-all text-muted-foreground">{c.email}</span></span>
      </span>
      <span><Standing c={c} monthly={monthly} /></span>
      <span className="col-span-full md:col-auto">
        <b>{whole(used)}</b><span className="text-sm text-muted-foreground"> of {whole(monthly)}</span>
        <Meter className="mt-1.5" part={used / monthly} hot={used >= monthly * 0.9} />
      </span>
      <span className="hidden md:block">{c.transfers}</span>
      <span className="hidden md:block">{c.last_sent ? new Date(c.last_sent).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Never'}</span>
      <ChevronRight className="hidden size-4 opacity-50 md:block" />
    </button>
  );
}
