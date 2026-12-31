import { StatusBadge } from '@/components/StatusBadge';
import { Card } from '@/components/ui/card';
import { gmd, usd, when } from '@/lib/format';
import { PAID_BY, WALLETS } from '@/lib/words';
import type { Payout } from '@/lib/types';

export const PayoutCard = ({ p }: { p: Payout }) => (
  <Card>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 text-sm break-words text-muted-foreground">
        <p className="text-[15px] text-foreground"><b>{p.recipient_name || p.phone_number}</b> <StatusBadge status={p.status === 'pending' ? 'sending' : p.status} /></p>
        <p>{WALLETS[p.channel]} · {p.phone_number} · {when(p.created_at)}</p>
        {p.paid_by && <p>{[`${p.sender_name} paid ${usd(p.received_cents ?? 0)}`, PAID_BY[p.paid_by ?? ''], p.payment_ref].filter(Boolean).join(' · ')}</p>}
        <p>{[p.created_by, p.note, p.error].filter(Boolean).join(' · ')}</p>
      </div>
      <b className="whitespace-nowrap">{gmd(p.amount_gmd)}</b>
    </div>
  </Card>
);
