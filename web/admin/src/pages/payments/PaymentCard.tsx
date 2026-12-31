import { StatusBadge, Tag } from '@/components/StatusBadge';
import { Card } from '@/components/ui/card';
import { ref, usd, when } from '@/lib/format';
import { STATUS } from '@/lib/words';
import { paidWith } from './paidWith';
import type { Payment } from '@/lib/types';

export function PaymentCard({ p }: { p: Payment }) {
  const t = p.transfer;
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-sm break-words text-muted-foreground">
          <p className="text-[15px] text-foreground">
            <b>{t?.sender || t?.email || 'No transfer found'}</b> {p.status === 'succeeded' ? <Tag tone="green">Paid</Tag> : <StatusBadge status={p.status} />}
            {p.refundedCents > 0 && <> <Tag tone="red">{p.refundedCents === p.amountCents ? 'Refunded' : `${usd(p.refundedCents)} refunded`}</Tag></>}
            {p.disputed && <> <Tag tone="red">Disputed</Tag></>}
          </p>
          <p>{paidWith(p)}</p>
          {p.failure && <p>{p.failure}</p>}
          <p>{[t && `${ref(t.id)} (${(STATUS[t.status] || [t.status])[0]})`, when(p.createdAt)].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="text-right font-semibold whitespace-nowrap">{usd(p.amountCents)}{p.feeCents != null && <p className="text-sm font-normal text-muted-foreground">Stripe took {usd(p.feeCents)}</p>}</div>
      </div>
    </Card>
  );
}
