import { useQuery } from '@tanstack/react-query';
import { Loading } from '@/components/Loading';
import { Card } from '@/components/ui/card';
import { balance, disputes } from '@/lib/queries';
import { Balance } from './Balance';
import { Dispute } from './Dispute';
import { PaymentList } from './PaymentList';
import type { PageProps } from '..';

export function Payments({ route }: PageProps) {
  const money = useQuery(balance()), open = useQuery(disputes());
  return (
    <Loading queries={[money, open]}>
      {(b, list) => (
        <>
          {b.test && <Card className="bg-[#fdf1dd] text-[#7a4403]">Stripe is in test mode: these are test payments, no real money moved.</Card>}
          <Balance balance={b} />
          {list.length > 0 && <h2 className="mt-3 text-lg font-semibold">Disputes</h2>}
          {list.map((d) => <Dispute key={d.id} d={d} test={b.test} />)}
          <PaymentList start={route.filter} />
        </>
      )}
    </Loading>
  );
}
