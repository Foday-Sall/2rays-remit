import { Graph } from '@/components/Graph';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import type { Day } from '@/lib/types';
import { dayBars } from './bars';

export const NewCustomers = ({ days }: { days: Day[] }) => (
  <Card>
    <SectionHeader icon="join" title="New customers" note="Sign-ups, last 14 days" />
    <CardContent><Graph height={250} {...dayBars(days, 'customers')} /></CardContent>
  </Card>
);
