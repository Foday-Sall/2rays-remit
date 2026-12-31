import { Card } from '@/components/ui/card';
import { when } from '@/lib/format';
import type { Customer } from '@/lib/types';

export const BlockedNotice = ({ c }: { c: Customer }) => (
  <Card className="bg-[#fdf1dd] text-[#7a4403]">
    <p><b>They cannot send. </b>{c.blocked_reason ? `Why: ${c.blocked_reason}. ` : ''}{c.blocked_by === 'dispute' ? 'Stopped because they disputed a payment' : `Stopped by ${c.blocked_by}`}, {when(c.blocked_at ?? '')}.</p>
  </Card>
);
