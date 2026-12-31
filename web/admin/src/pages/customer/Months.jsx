import { Graph } from '@/components/Graph';
import { Heading } from '@/components/Heading';
import { Card } from '@/components/ui/card';
import { dayName, usd } from '@/lib/format';

const month = (m, options) => dayName(`${m}-01`, options);

export const Months = ({ months }) => (
  <Card>
    <Heading note="Each month, last 12 months">Money sent</Heading>
    <Graph about="Dollars sent each month" format={(v) => `$${Math.round(v).toLocaleString('en-US')}`}
      data={months.map((m) => ({ value: m.cents / 100, label: month(m.month, { month: 'short' }), tip: `${month(m.month, { month: 'long', year: 'numeric' })}: ${usd(m.cents)}` }))} />
  </Card>
);
