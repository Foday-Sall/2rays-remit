import { DONE, noteOf } from '@/lib/changes';
import { place, usd, whole } from '@/lib/format';
import { REASONS } from '@/lib/words';

// One line per thing that happened to this customer: transfers apart from changes.
export function historyLines(c) {
  const sent = c.history.transfers.map((t) => {
    const unpaid = ['CREATED', 'EXPIRED'].includes(t.status), sum = whole(t.send_cents / 100);
    return { at: t.created_at, icon: 'plane', text: `${unpaid ? 'Started' : 'Sent'} ${sum} to ${t.recipient}`, note: unpaid ? 'did not pay' : place(t), outcome: t.status };
  });
  const changed = [
    ...c.history.changes.map((a) => {
      const [text, icon] = DONE[a.action] || [a.action];
      return { at: a.created_at, icon: icon || 'limit', text, note: [noteOf(a), `by ${a.admin_email}`].filter(Boolean).join(', ') };
    }),
    ...c.history.disputes.map((d) => ({ at: d.created_at, icon: 'stop', text: `Disputed ${usd(d.amount_cents)}`, note: REASONS[d.reason] || d.reason, status: d.status })),
    c.submitted_at && { at: c.submitted_at, icon: 'id', text: 'Sent their ID' },
    c.joined && { at: c.joined, icon: 'join', text: 'Joined' },
  ].filter(Boolean);
  return { sent, changed };
}
