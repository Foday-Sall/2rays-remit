import { Face } from '@/components/Face';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { day } from '@/lib/format';
import type { Account } from '@/lib/types';
import { AccountState } from './AccountState';
import { Methods } from './Method';

export function AccountCard({ a }: { a: Account }) {
  const name = a.name || a.email, last = a.history.find((h) => !h.refused)?.at;
  return (
    <Card className="flex-row flex-wrap items-center gap-4 bg-lime px-5 md:flex-nowrap md:gap-6 md:px-6">
      <Face name={name} big />
      <div className="min-w-0 flex-1">
        <AccountState banned={a.banned} open={a.sessions.length} />
        <CardTitle role="heading" aria-level={2} className="my-1 text-2xl leading-tight tracking-tight break-words md:text-[29px]">{name}</CardTitle>
        <CardDescription className="break-all text-lime-text">{a.email}</CardDescription>
        <div className="mt-2 text-sm font-medium"><Methods ids={a.providers} /></div>
      </div>
      <dl className="flex w-full justify-between gap-8 md:w-auto">
        {[['Signed up', day(a.joined)], ['Last sign-in', last ? day(last) : 'Not seen yet']].map(([k, v]) => (
          <div key={k}><dt className="text-sm text-lime-text">{k}</dt><dd className="text-lg font-medium tracking-tight md:text-[22px]">{v}</dd></div>
        ))}
      </dl>
    </Card>
  );
}
