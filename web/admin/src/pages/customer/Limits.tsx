import { Meter } from '@/components/Meter';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { whole } from '@/lib/format';
import type { Customer } from '@/lib/types';

const Limit = ({ label, used, most }: { label: string; used: number; most: number }) => (
  <div className="grid gap-2">
    <div className="flex justify-between gap-3"><span>{label}</span><span><b>{whole(used / 100)}</b><span className="text-sm text-muted-foreground"> of {whole(most / 100)}</span></span></div>
    <Meter part={used / most} hot={used >= most * 0.9} />
  </div>
);

export function Limits({ c }: { c: Customer }) {
  const l = c.limits, own = c.max_usd || c.daily_usd || c.monthly_usd;
  return (
    <Card>
      <SectionHeader icon="gauge" title="Limits" note={own ? 'Only for this person' : l.carried ? 'Lowered on their other account' : 'Same as everyone'} />
      <CardContent className="grid gap-5">
        <Limit label="Last 24 hours" used={l.dayCents} most={l.dailyCents} />
        <Limit label="Last 30 days" used={l.monthCents} most={l.monthlyCents} />
        <Separator />
        <div className="flex justify-between gap-3"><span>Most in one send</span><b>{whole(l.maxCents / 100)}</b></div>
      </CardContent>
    </Card>
  );
}
