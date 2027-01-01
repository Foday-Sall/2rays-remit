import { Nothing } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { SectionHeader } from '@/components/SectionHeader';
import { Tag } from '@/components/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { refusedWhy } from '@/lib/device';
import { when } from '@/lib/format';
import type { Account } from '@/lib/types';
import { DeviceItem } from './DeviceItem';
import { Method } from './Method';

export const PastSignIns = ({ a }: { a: Account }) => (
  <Card>
    <SectionHeader icon="clock" title="Sign-in history" note={`Signed up ${when(a.joined)}`} />
    <CardContent className="px-3 md:px-4">
      {a.history.length ? <ItemList>{a.history.map((h) => <DeviceItem key={h.id} agent={h.user_agent} lines={[when(h.at), h.ip]}>{h.refused ? <Tag tone="red">{refusedWhy(h.refused)}</Tag> : <Method id={h.method} />}</DeviceItem>)}</ItemList> : <Nothing icon="clock" text="No sign-ins yet" />}
    </CardContent>
  </Card>
);
