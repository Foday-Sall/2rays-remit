import { RecordCard } from '@/components/RecordCard';
import { StatusBadge, Tag } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { ref, usd, when } from '@/lib/format';
import type { Dispute as Row } from '@/lib/types';
import { REASONS, STATUS } from '@/lib/words';
import { IconTile } from '@/components/Icon';

export function Dispute({ d, test }: { d: Row; test: boolean }) {
  const reply = d.status.endsWith('needs_response');
  return (
    <RecordCard icon={<IconTile name="shield" />} title={d.sender || d.email || 'Unknown customer'} tags={<><StatusBadge status={d.status} />{d.blocked && <Tag tone="red">Blocked</Tag>}</>} amount={usd(d.amount_cents)}
      lines={[
        REASONS[d.reason] || d.reason.replaceAll('_', ' '),
        [d.transfer_id && `${ref(d.transfer_id)} (${(STATUS[d.transfer_status ?? ''] || [d.transfer_status])[0]})`, when(d.created_at)].filter(Boolean).join(' · '),
        d.due_by && reply && <b className="text-foreground">Reply before {when(d.due_by)}</b>,
      ]}
      actions={
        <Button variant="secondary" asChild>
          <a href={`https://dashboard.stripe.com/${test ? 'test/' : ''}disputes/${encodeURIComponent(d.id)}`} target="_blank" rel="noopener noreferrer">{reply ? 'Send proof in Stripe' : 'Open in Stripe'}</a>
        </Button>
      } />
  );
}
