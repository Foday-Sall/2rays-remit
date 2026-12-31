import { Ban } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { when } from '@/lib/format';
import type { Customer } from '@/lib/types';

export const BlockedNotice = ({ c }: { c: Customer }) => (
  <Alert variant="warning">
    <Ban />
    <AlertTitle>They cannot send.</AlertTitle>
    <AlertDescription>{c.blocked_reason ? `Why: ${c.blocked_reason}. ` : ''}{c.blocked_by === 'dispute' ? 'Stopped because they disputed a payment' : `Stopped by ${c.blocked_by}`}, {when(c.blocked_at ?? '')}.</AlertDescription>
  </Alert>
);
