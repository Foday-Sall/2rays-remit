import { Nothing } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';
import { METHOD } from '@/lib/device';
import { when } from '@/lib/format';
import type { Account } from '@/lib/types';
import { DeviceItem } from './DeviceItem';

export const PastSignIns = ({ a }: { a: Account }) => (
  <Card>
    <SectionHeader icon="clock" title="Sign-in history" note={`Signed up ${when(a.joined)}`} />
    <CardContent className="px-3 md:px-4">
      {a.history.length ? <ItemList>{a.history.map((h) => <DeviceItem key={h.id} agent={h.user_agent} lines={[when(h.at), METHOD[h.method], h.ip]} />)}</ItemList> : <Nothing icon="clock" text="No sign-ins yet" />}
    </CardContent>
  </Card>
);
