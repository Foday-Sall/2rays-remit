import { Donut } from '@/components/Donut';
import { Nothing } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import type { StatusCount } from '@/lib/types';

const GROUPS = [
  ['done', 'Delivered', '#5d8a00', ['DELIVERED']],
  ['way', 'On the way', '#2a62c9', ['PAID', 'PAYOUT_PENDING']],
  ['failed', 'Needs attention', '#c2410c', ['PAYOUT_FAILED']],
  ['refunded', 'Refunded', '#8a4fc0', ['REFUNDED']],
] as const;

export function Outcomes({ statuses }: { statuses: StatusCount[] }) {
  const slices = GROUPS.map(([key, label, fill, names]) => {
    const value = statuses.filter((s) => (names as readonly string[]).includes(s.status)).reduce((sum, s) => sum + s.transfers, 0);
    return { key, label, fill, value, shown: String(value) };
  });
  const all = slices.reduce((sum, s) => sum + s.value, 0);
  return (
    <Card>
      <SectionHeader icon="transfers" title="How transfers went" note="Last 30 days" />
      <CardContent>
        {all ? <Donut slices={slices} total={`${Math.round((slices[0].value / all) * 100)}%`} under="delivered" about="Transfers of the last 30 days by how they went" /> : <Nothing />}
      </CardContent>
    </Card>
  );
}
