import { RecordCard } from '@/components/RecordCard';
import { StatusBadge } from '@/components/StatusBadge';
import { gmd, usd, when } from '@/lib/format';
import type { Payout } from '@/lib/types';
import { PAID_BY, WALLETS } from '@/lib/words';
import { WalletLogo } from '@/components/WalletLogo';

export const PayoutCard = ({ p }: { p: Payout }) => (
  <RecordCard icon={<WalletLogo id={p.channel} />} title={p.recipient_name || p.phone_number || p.account_number || ''} tags={<StatusBadge status={p.status === 'pending' ? 'sending' : p.status} />} amount={gmd(p.amount_gmd)}
    lines={[
      `${WALLETS[p.channel]} · ${p.phone_number ?? p.account_number} · ${when(p.created_at)}`,
      p.paid_by && [`${p.sender_name} paid ${usd(p.received_cents ?? 0)}`, PAID_BY[p.paid_by], p.payment_ref].filter(Boolean).join(' · '),
      [p.created_by, p.note, p.error].filter(Boolean).join(' · '),
    ]} />
);
