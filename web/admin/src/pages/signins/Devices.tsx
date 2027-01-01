import { Nothing } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { day, when } from '@/lib/format';
import type { Account } from '@/lib/types';
import { DeviceItem } from './DeviceItem';
import { useEndSession } from './useEndSession';

// Where they are signed in at this moment.
export function Devices({ a }: { a: Account }) {
  const { end, busy } = useEndSession();
  return (
    <Card>
      <SectionHeader icon="phone" title="Open sessions" note="Phones and browsers signed in now" />
      <CardContent className="px-3 md:px-4">
        {a.sessions.length ? (
          <ItemList>
            {a.sessions.map((s) => (
              <DeviceItem key={s.id} agent={s.user_agent} lines={[`Since ${when(s.since)}`, `last active ${day(s.seen)}`, s.ip]}>
                <Button variant="secondary" size="sm" disabled={busy} onClick={() => end(a.id, s)}>Sign out</Button>
              </DeviceItem>
            ))}
          </ItemList>
        ) : <Nothing icon="phone" text="Not signed in anywhere" />}
      </CardContent>
    </Card>
  );
}
