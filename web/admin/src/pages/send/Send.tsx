import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Loading } from '@/components/Loading';
import { payouts, pricing } from '@/lib/queries';
import { PayoutCard } from './PayoutCard';
import { SendForm } from './SendForm';

export function Send() {
  const rows = useQuery(payouts()), price = useQuery(pricing());
  const [sent, setSent] = useState(0);
  return (
    <Loading queries={[rows, price]}>
      {(list, p) => (
        <>
          <SendForm key={sent} price={p} onSent={() => setSent((n) => n + 1)} />
          {list.map((row) => <PayoutCard key={row.id} p={row} />)}
        </>
      )}
    </Loading>
  );
}
