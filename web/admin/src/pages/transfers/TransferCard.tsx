import { RecordCard } from '@/components/RecordCard';
import { StatusBadge } from '@/components/StatusBadge';
import { gmd, ref, usd, when } from '@/lib/format';
import type { Transfer } from '@/lib/types';
import { WALLETS } from '@/lib/words';
import { TransferActions } from './TransferActions';
import { WalletLogo } from '@/components/WalletLogo';

export function TransferCard({ t }: { t: Transfer }) {
  const to = t.account_number || t.phone_number || '';
  return (
    <RecordCard icon={<WalletLogo id={t.channel} />} title={t.recipient_name || to} tags={<StatusBadge status={t.status} />} amount={gmd(t.receive_gmd)} under={`paid ${usd(t.total_cents)}`}
      lines={[
        `${t.bank_name || WALLETS[t.channel] || t.channel} · ${to}`,
        `From ${t.sender || 'unknown'} · ${t.email || ''}`,
        `${ref(t.id)} · ${when(t.created_at)}${t.payout_id?.startsWith('manual:') ? ` · receipt ${t.payout_id.slice(7)}` : ''}`,
        t.status === 'PAID' && t.payout_error && `Why it waits: ${t.payout_error.slice(0, 120)}`,
        t.by_hand_at && t.status === 'PAID' && 'You are sending this one. Nothing is sent automatically.',
        t.refund_failed_at && 'Their bank sent the refund back. Pay them back another way.',
      ]}
      actions={t.status === 'PAID' && <TransferActions t={t} to={to} />} />
  );
}
