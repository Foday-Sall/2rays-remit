import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { Graph } from '@/components/Graph';
import { Heading } from '@/components/Heading';
import { Card } from '@/components/ui/card';
import { dayBars, type Measure } from './bars';
import type { Day } from '@/lib/types';

const NOTES = { cents: 'Dollars sent, last 14 days', transfers: 'Transfers, last 14 days', customers: 'Sign-ups, last 14 days' };

export function DayByDay({ days }: { days: Day[] }) {
  const [graph, setGraph] = useState<Measure>('cents');
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Heading note={NOTES[graph]}>Day by day</Heading>
        <Chips onCard label="Graph" choices={[['cents', 'Money'], ['transfers', 'Transfers'], ['customers', 'Customers']]} value={graph} onPick={(v) => setGraph(v as Measure)} />
      </div>
      <Graph {...dayBars(days, graph)} />
    </Card>
  );
}
