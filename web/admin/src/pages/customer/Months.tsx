import { Graph } from '@/components/Graph';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import { dayName, usd } from '@/lib/format';
import type { Customer } from '@/lib/types';

const month = (m: string, options: Intl.DateTimeFormatOptions) => dayName(`${m}-01`, options);

export const Months = ({ months }: { months: Customer['months'] }) => (
  <Card>
    <SectionHeader icon="calendar" title="Money sent" note="Each month, last 12 months" />
    <CardContent>
      <Graph about="Dollars sent each month" format={(v) => `$${Math.round(v).toLocaleString('en-US')}`}
        data={months.map((m) => ({ value: m.cents / 100, label: month(m.month, { month: 'short' }), tip: `${month(m.month, { month: 'long', year: 'numeric' })}: ${usd(m.cents)}` }))} />
    </CardContent>
  </Card>
);
