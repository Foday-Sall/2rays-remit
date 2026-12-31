import { StatusBadge } from '@/components/StatusBadge';
import { Card } from '@/components/ui/card';
import { gmd, ref, usd, when } from '@/lib/format';
import { WALLETS } from '@/lib/words';
import { TransferActions } from './TransferActions';
import type { Transfer } from '@/lib/types';

export function TransferCard({ t }: { t: Transfer }) {
  const to = t.account_number || t.phone_number || '';
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-sm break-words text-muted-foreground">
          <p className="text-[15px] text-foreground"><b>{t.recipient_name || to}</b> <StatusBadge status={t.status} /></p>
          <p>{t.bank_name || WALLETS[t.channel] || t.channel} · {to}</p>
          <p>From {t.sender || 'unknown'} · {t.email || ''}</p>
          <p>{ref(t.id)} · {when(t.created_at)}{t.payout_id?.startsWith('manual:') ? ` · receipt ${t.payout_id.slice(7)}` : ''}</p>
          {t.status === 'PAID' && t.payout_error && <p>Waychit said: {t.payout_error.slice(0, 120)}</p>}
        </div>
        <div className="text-right font-semibold whitespace-nowrap">{gmd(t.receive_gmd)}<p className="text-sm font-normal text-muted-foreground">paid {usd(t.total_cents)}</p></div>
      </div>
      {t.status === 'PAID' && <TransferActions t={t} to={to} />}
    </Card>
  );
}
