import { Face } from '@/components/Face';
import { Standing } from '@/components/Standing';
import { Tag } from '@/components/StatusBadge';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { round } from '@/lib/format';
import type { Customer } from '@/lib/types';

export function PersonCard({ c }: { c: Customer }) {
  const name = c.name || c.email, l = c.limits;
  const joined = c.joined && `joined ${new Date(c.joined).toLocaleDateString(undefined, { dateStyle: 'medium' })}`;
  return (
    <Card className="flex-row flex-wrap items-center gap-4 bg-lime px-5 md:flex-nowrap md:gap-6 md:px-6">
      <Face name={name} big />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-1.5">
          <Standing c={{ ...c, month_cents: l.monthCents }} monthly={l.monthlyCents / 100} />
          {c.kyc === 'approved' && <Tag tone="white">ID approved</Tag>}
        </div>
        <CardTitle role="heading" aria-level={2} className="my-1 text-2xl leading-tight tracking-tight break-words md:text-[29px]">{name}</CardTitle>
        <CardDescription className="break-all text-lime-text">{[c.email, joined].filter(Boolean).join(', ')}</CardDescription>
      </div>
      <dl className="flex w-full justify-between gap-8 md:w-auto">
        {[['Sent in total', round(c.cents)], ['Transfers', c.transfers], ['Disputes', c.history.disputes.length]].map(([k, v]) => (
          <div key={k}><dt className="text-sm text-lime-text">{k}</dt><dd className="text-[23px] font-medium tracking-tight md:text-[28px]">{v}</dd></div>
        ))}
      </dl>
    </Card>
  );
}
