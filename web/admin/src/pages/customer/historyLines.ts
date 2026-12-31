import { DONE, noteOf } from '@/lib/changes';
import { place, usd, whole } from '@/lib/format';
import { REASONS } from '@/lib/words';
import type { IconName } from '@/components/LineIcon';
import type { Customer } from '@/lib/types';

// One line per thing that happened to this customer: transfers apart from changes.
export type Line = { at: string; icon: IconName; text: string; note?: string; outcome?: string; status?: string };

export function historyLines(c: Customer) {
  const sent = c.history.transfers.map((t): Line => {
    const unpaid = ['CREATED', 'EXPIRED'].includes(t.status), sum = whole(t.send_cents / 100);
    return { at: t.created_at, icon: 'plane', text: `${unpaid ? 'Started' : 'Sent'} ${sum} to ${t.recipient}`, note: unpaid ? 'did not pay' : place(t), outcome: t.status };
  });
  const changed = ([
    ...c.history.changes.map((a): Line => {
      const [text, icon] = DONE[a.action] || [a.action];
      return { at: a.created_at, icon: icon || 'limit', text, note: [noteOf(a), `by ${a.admin_email}`].filter(Boolean).join(', ') };
    }),
    ...c.history.disputes.map((d) => ({ at: d.created_at, icon: 'stop' as const, text: `Disputed ${usd(d.amount_cents)}`, note: REASONS[d.reason] || d.reason, status: d.status })),
    c.submitted_at && { at: c.submitted_at, icon: 'id' as const, text: 'Sent their ID' },
    c.joined && { at: c.joined, icon: 'join' as const, text: 'Joined' },
  ] as (Line | null | '')[]).filter((line): line is Line => !!line);
  return { sent, changed };
}
