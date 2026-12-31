import { Heading } from '@/components/Heading';
import { Meter } from '@/components/Meter';
import { Card } from '@/components/ui/card';
import { whole } from '@/lib/format';
import type { Customer } from '@/lib/types';

const Limit = ({ label, used, most }: { label: string; used: number; most: number }) => (
  <div className="mt-5">
    <div className="flex justify-between gap-3"><span>{label}</span><span><b>{whole(used / 100)}</b><span className="text-sm text-muted-foreground"> of {whole(most / 100)}</span></span></div>
    <Meter className="mt-2" part={used / most} hot={used >= most * 0.9} />
  </div>
);

export function Limits({ c }: { c: Customer }) {
  const l = c.limits, own = c.max_usd || c.daily_usd || c.monthly_usd;
  return (
    <Card>
      <Heading note={own ? 'Only for this person' : 'Same as everyone'}>Limits</Heading>
      <Limit label="Last 24 hours" used={l.dayCents} most={l.dailyCents} />
      <Limit label="Last 30 days" used={l.monthCents} most={l.monthlyCents} />
      <div className="mt-5 flex justify-between gap-3 border-t pt-4"><span>Most in one send</span><b>{whole(l.maxCents / 100)}</b></div>
    </Card>
  );
}
