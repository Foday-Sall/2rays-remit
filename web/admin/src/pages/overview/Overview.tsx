import { useQuery } from '@tanstack/react-query';
import { Loading } from '@/components/Loading';
import { overview, summary } from '@/lib/queries';
import { DayByDay } from './DayByDay';
import { Greeting } from './Greeting';
import { Kpis } from './Kpis';
import { Latest } from './Latest';
import { NewCustomers } from './NewCustomers';
import { Outcomes } from './Outcomes';
import { Todo } from './Todo';
import { Wallets } from './Wallets';
import type { PageProps } from '..';

export function Overview({ me }: PageProps) {
  const data = useQuery(overview()), counts = useQuery(summary());
  return (
    <Loading queries={[data, counts]}>
      {({ days, wallets, statuses, latest }, s) => (
        <>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <Greeting name={(me.name || '').trim().split(/\s+/)[0]} today={days[days.length - 1]} waiting={s.waiting + s.ids + s.disputes} />
            <Todo counts={s} />
          </div>
          <Kpis days={days} />
          <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><DayByDay days={days} /><Wallets wallets={wallets} /></div>
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><Outcomes statuses={statuses} /><NewCustomers days={days} /></div>
          <Latest rows={latest} />
        </>
      )}
    </Loading>
  );
}
