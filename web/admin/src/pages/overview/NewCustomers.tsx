import { Graph } from '@/components/Graph';
import { Heading } from '@/components/Heading';
import { Card } from '@/components/ui/card';
import { dayBars } from './bars';
import type { Day } from '@/lib/types';

export const NewCustomers = ({ days }: { days: Day[] }) => (
  <Card>
    <Heading note="Sign-ups, last 14 days">New customers</Heading>
    <Graph height={230} {...dayBars(days, 'customers')} />
  </Card>
);
