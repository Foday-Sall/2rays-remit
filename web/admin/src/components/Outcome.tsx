import { OutcomeMark } from './OutcomeMark';
import type { Mark } from './OutcomeMark';

// The same words and marks as in the customer's app.
const OUTCOME: Record<string, [string, Mark]> = { DELIVERED: ['Completed', 'ok'], PAID: ['Pending', 'wait'], PAYOUT_PENDING: ['Pending', 'wait'], PAYOUT_FAILED: ['Failed', 'bad'], REFUNDED: ['Refunded', 'back'], CREATED: ['Not paid', 'back'], EXPIRED: ['Not paid', 'back'] };

export function Outcome({ status }: { status: string }) {
  const [label, mark] = OUTCOME[status] || [status, 'wait' as const];
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
      <OutcomeMark mark={mark} />
      <span className="max-sm:sr-only">{label}</span>
    </span>
  );
}
