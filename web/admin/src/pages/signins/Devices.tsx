import { ask } from '@/components/confirm/confirm';
import { Nothing } from '@/components/EmptyState';
import { ItemList } from '@/components/ItemList';
import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAction } from '@/hooks/useAction';
import { deviceOf } from '@/lib/device';
import { when } from '@/lib/format';
import type { Account, Session } from '@/lib/types';
import { DeviceItem } from './DeviceItem';

// Where they are signed in at this moment.
export function Devices({ a }: { a: Account }) {
  const action = useAction();
  const end = async (s: Session) => {
    const device = deviceOf(s.user_agent).name;
    if (await ask(`Sign out ${device}?`, 'Only this one is signed out. Their others stay open.', { yes: 'Sign out' })) action.mutate({ path: `/admin/api/signins/people/${encodeURIComponent(a.id)}/sign-out`, body: { sessionId: s.id }, message: `${device} was signed out` });
  };
  return (
    <Card>
      <SectionHeader icon="phone" title="Signed in now" note="Phones and browsers open on this account" />
      <CardContent className="px-3 md:px-4">
        {a.sessions.length ? (
          <ItemList>
            {a.sessions.map((s) => (
              <DeviceItem key={s.id} agent={s.user_agent} lines={[`Since ${when(s.since)}`, s.ip]}>
                <Button variant="secondary" size="sm" disabled={action.isPending} onClick={() => end(s)}>Sign out</Button>
              </DeviceItem>
            ))}
          </ItemList>
        ) : <Nothing icon="phone" text="Not signed in anywhere" />}
      </CardContent>
    </Card>
  );
}
