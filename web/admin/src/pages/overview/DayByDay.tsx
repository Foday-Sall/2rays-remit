import { useState } from 'react';
import { Chips } from '@/components/Chips';
import { Graph } from '@/components/Graph';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import type { Day } from '@/lib/types';
import { dayBars, type Measure } from './bars';

const NOTES = { cents: 'Dollars sent, last 14 days', transfers: 'Transfers, last 14 days', customers: 'Sign-ups, last 14 days' };

export function DayByDay({ days }: { days: Day[] }) {
  const [graph, setGraph] = useState<Measure>('cents');
  return (
    <Card>
      <SectionHeader title="Day by day" note={NOTES[graph]}>
        <Chips onCard label="Graph" choices={[['cents', 'Money'], ['transfers', 'Transfers'], ['customers', 'Customers']]} value={graph} onPick={(v) => setGraph(v as Measure)} />
      </SectionHeader>
      <CardContent><Graph {...dayBars(days, graph)} /></CardContent>
    </Card>
  );
}
