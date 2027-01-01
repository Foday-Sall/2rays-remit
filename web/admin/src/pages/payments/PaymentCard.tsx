import { RecordCard } from '@/components/RecordCard';
import { StatusBadge, Tag } from '@/components/StatusBadge';
import { ref, usd, when } from '@/lib/format';
import type { Payment } from '@/lib/types';
import { STATUS } from '@/lib/words';
import { paidWith } from './paidWith';
import { IconTile } from '@/components/Icon';

export function PaymentCard({ p }: { p: Payment }) {
  const t = p.transfer;
  const tags = (
    <>
      {p.status === 'succeeded' ? <Tag tone="green">Paid</Tag> : <StatusBadge status={p.status} />}
      {p.refundedCents > 0 && <Tag tone="red">{p.refundedCents === p.amountCents ? 'Refunded' : `${usd(p.refundedCents)} refunded`}</Tag>}
      {p.disputed && <Tag tone="red">Disputed</Tag>}
    </>
  );
  return (
    <RecordCard icon={<IconTile name="payments" />} title={t?.sender || t?.email || 'No transfer found'} tags={tags} amount={usd(p.amountCents)} under={p.feeCents == null ? undefined : `Stripe took ${usd(p.feeCents)}`}
      lines={[paidWith(p), p.failure, [t && `${ref(t.id)} (${(STATUS[t.status] || [t.status])[0]})`, when(p.createdAt)].filter(Boolean).join(' · ')]} />
  );
}
