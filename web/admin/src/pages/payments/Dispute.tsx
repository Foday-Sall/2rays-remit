import { StatusBadge, Tag } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ref, usd, when } from '@/lib/format';
import { REASONS, STATUS } from '@/lib/words';
import type { Dispute as Row } from '@/lib/types';

export function Dispute({ d, test }: { d: Row; test: boolean }) {
  const reply = d.status.endsWith('needs_response');
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-sm break-words text-muted-foreground">
          <p className="text-[15px] text-foreground"><b>{d.sender || d.email || 'Unknown customer'}</b> <StatusBadge status={d.status} /> {d.blocked && <Tag tone="red">Blocked</Tag>}</p>
          <p>{REASONS[d.reason] || d.reason.replaceAll('_', ' ')}</p>
          <p>{[d.transfer_id && `${ref(d.transfer_id)} (${(STATUS[d.transfer_status ?? ''] || [d.transfer_status])[0]})`, when(d.created_at)].filter(Boolean).join(' · ')}</p>
          {d.due_by && reply && <p className="text-foreground"><b>Reply before {when(d.due_by)}</b></p>}
        </div>
        <b className="whitespace-nowrap">{usd(d.amount_cents)}</b>
      </div>
      <Button variant="secondary" asChild className="mt-3.5 self-start">
        <a href={`https://dashboard.stripe.com/${test ? 'test/' : ''}disputes/${encodeURIComponent(d.id)}`} target="_blank" rel="noopener noreferrer">{reply ? 'Send proof in Stripe' : 'Open in Stripe'}</a>
      </Button>
    </Card>
  );
}
