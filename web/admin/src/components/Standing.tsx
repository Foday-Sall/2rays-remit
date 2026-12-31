import { Tag } from './StatusBadge';
import type { Num, OwnLimits } from '@/lib/types';
import type { Tone } from '@/lib/words';

type Who = OwnLimits & { blocked: boolean; kyc: string | null; idNeeded: boolean; month_cents: Num };

export function Standing({ c, monthly }: { c: Who; monthly: number }) {
  const [label, tone]: [string, Tone] = c.blocked ? ['Stopped', 'red'] : c.kyc === 'pending' ? ['ID to review', 'amber'] : c.kyc === 'rejected' ? ['ID rejected', 'red'] : c.idNeeded && c.kyc !== 'approved' ? ['No ID yet', 'plain']
    : Number(c.month_cents) / 100 >= monthly * 0.9 ? ['Close to limit', 'amber'] : c.max_usd || c.daily_usd || c.monthly_usd ? ['Own limits', 'blue'] : ['Can send', 'green'];
  return <Tag tone={tone}>{label}</Tag>;
}
