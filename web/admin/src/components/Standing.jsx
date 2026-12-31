import { Tag } from './StatusBadge';

export function Standing({ c, monthly }) {
  const [label, tone] = c.blocked ? ['Stopped', 'red'] : c.kyc === 'pending' ? ['ID to review', 'amber'] : c.kyc === 'rejected' ? ['ID rejected', 'red'] : c.idNeeded && c.kyc !== 'approved' ? ['No ID yet', 'plain']
    : c.month_cents / 100 >= monthly * 0.9 ? ['Close to limit', 'amber'] : c.max_usd || c.daily_usd || c.monthly_usd ? ['Own limits', 'blue'] : ['Can send', 'green'];
  return <Tag tone={tone}>{label}</Tag>;
}
