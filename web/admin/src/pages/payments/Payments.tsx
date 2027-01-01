import { useQuery } from '@tanstack/react-query';
import { Loading } from '@/components/Loading';
import { FlaskConical } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { balance, disputes } from '@/lib/queries';
import { Balance } from './Balance';
import { Dispute } from './Dispute';
import { PaymentList } from './PaymentList';
import type { PageProps } from '..';
import { IconTile } from '@/components/Icon';

export function Payments({ route }: PageProps) {
  const money = useQuery(balance()), open = useQuery(disputes());
  return (
    <Loading queries={[money, open]}>
      {(b, list) => (
        <>
          {b.test && <Alert variant="warning"><FlaskConical /><AlertTitle>Stripe is in test mode</AlertTitle><AlertDescription>These are test payments, no real money moved.</AlertDescription></Alert>}
          <Balance balance={b} />
          {list.length > 0 && <h2 className="mt-3 flex items-center gap-3 text-lg font-semibold"><IconTile name="shield" />Disputes</h2>}
          {list.map((d) => <Dispute key={d.id} d={d} test={b.test} />)}
          <PaymentList start={route.filter} />
        </>
      )}
    </Loading>
  );
}
