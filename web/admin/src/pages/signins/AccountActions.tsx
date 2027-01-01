import { ask, askText } from '@/components/confirm/confirm';
import { LineIcon } from '@/components/LineIcon';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/useAction';
import { go } from '@/hooks/useRoute';
import type { Account } from '@/lib/types';

export function AccountActions({ a, mine }: { a: Account; mine: boolean }) {
  const action = useAction();
  const name = a.name || a.email, path = `/admin/api/signins/people/${encodeURIComponent(a.id)}`;
  const signOut = async () => {
    if (await ask(`Sign ${name} out everywhere?`, 'Every phone and browser is signed out at once. They can sign in again.', { yes: 'Sign out' })) action.mutate({ path: `${path}/sign-out`, message: `${name} was signed out` });
  };
  const ban = async () => {
    const reason = await askText(`Ban ${name} from signing in?`, 'They are signed out now and cannot come back in until you allow it. Transfers already paid still go through.', { yes: 'Ban', danger: true, input: 'Why? Only admins see this' });
    if (reason) action.mutate({ path: `${path}/ban`, body: { reason }, message: `${name} is banned` });
  };
  const allow = async () => {
    if (await ask(`Let ${name} sign in again?`, 'They can sign in as soon as you confirm.', { yes: 'Allow' })) action.mutate({ path: `${path}/unban`, message: `${name} can sign in again` });
  };
  return (
    <div className="grid grid-cols-2 gap-2 md:flex md:[&>:last-child]:ml-auto">
      <Button variant="card" onClick={() => go('customer', a.id)}><LineIcon name="join" />See customer</Button>
      <Button variant="card" disabled={action.isPending || !a.sessions.length} onClick={signOut}><LineIcon name="back" />Sign out all</Button>
      {a.banned && <Button variant="card" disabled={action.isPending} onClick={allow}><LineIcon name="check" />Allow sign-in</Button>}
      {!a.banned && !mine && <Button variant="card" className="text-destructive" disabled={action.isPending} onClick={ban}><LineIcon name="stop" />Ban</Button>}
    </div>
  );
}
