import { useQuery } from '@tanstack/react-query';
import { Loading } from '@/components/Loading';
import { customer, pricing } from '@/lib/queries';
import { Actions } from './Actions';
import { BlockedNotice } from './BlockedNotice';
import { History } from './History';
import { Limits } from './Limits';
import { Months } from './Months';
import { PersonCard } from './PersonCard';
import { Recipients } from './Recipients';
import type { PageProps } from '..';

export function Customer({ route }: PageProps) {
  const data = useQuery(customer(route.id)), all = useQuery(pricing());
  return (
    <Loading queries={[data, all]}>
      {(c, price) => (
        <>
          <PersonCard c={c} />
          {c.blocked && <BlockedNotice c={c} />}
          <Actions c={c} price={price} />
          <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><Months months={c.months} /><Limits c={c} /></div>
          <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><History c={c} /><Recipients rows={c.recipients} /></div>
        </>
      )}
    </Loading>
  );
}
