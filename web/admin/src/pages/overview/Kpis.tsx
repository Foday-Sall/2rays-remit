import { round, total } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Kpi } from './Kpi';
import type { ReactNode } from 'react';
import type { Day } from '@/lib/types';

// This week's total and how it compares with the week before.
function week(days: Day[], key: 'cents' | 'transfers' | 'customers', dark?: boolean): [number, ReactNode] {
  const now = total(days.slice(-7), key), before = total(days.slice(-14, -7), key);
  if (!before) return [now, 'last 7 days'];
  const change = Math.round((now / before - 1) * 100);
  const tone = dark ? 'bg-white/15 text-white' : change < 0 ? 'bg-[#fbe3e3] text-destructive' : 'bg-[#e3f4ea] text-success';
  return [now, <><span className={cn('mr-1 inline-block rounded-full px-2 text-[13px] font-semibold max-sm:table', tone)}>{change < 0 ? '' : '+'}{change}%</span>vs 7 days before</>];
}

export function Kpis({ days }: { days: Day[] }) {
  const sent = total(days, 'transfers');
  const [money, moneyNote] = week(days, 'cents', true), [count, countNote] = week(days, 'transfers'), [people, peopleNote] = week(days, 'customers');
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Kpi dark label="Money sent, 7 days" icon="send" value={round(money)} note={moneyNote} line={days.map((d) => d.cents)} />
      <Kpi label="Transfers, 7 days" icon="transfers" value={count} note={countNote} line={days.map((d) => d.transfers)} />
      <Kpi label="New customers, 7 days" icon="customers" value={people} note={peopleNote} line={days.map((d) => d.customers)} />
      <Kpi label="Average send" icon="payments" value={sent ? round(total(days, 'cents') / sent) : '$0'} note="last 30 days" line={days.map((d) => (d.transfers ? d.cents / d.transfers : 0))} />
    </div>
  );
}
