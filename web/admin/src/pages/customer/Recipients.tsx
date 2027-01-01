import { Nothing } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { PersonItem } from '@/components/PersonItem';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import { place, round } from '@/lib/format';
import type { Recipient } from '@/lib/types';

export const Recipients = ({ rows }: { rows: Recipient[] }) => (
  <Card>
    <SectionHeader icon="customers" title="Sends to" note="Last 12 months" />
    <CardContent className="px-3 md:px-4">
      {rows.length ? <ItemList>{rows.map((r) => <PersonItem key={r.channel + r.number} name={r.name || r.number} note={`${place(r)}, ${r.number}`}><b className="whitespace-nowrap">{round(r.cents)}</b></PersonItem>)}</ItemList> : <Nothing icon="customers" text="Nobody yet" />}
    </CardContent>
  </Card>
);
