import { ask, askText } from '@/components/confirm/confirm';
import { LineIcon } from '@/components/LineIcon';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/useAction';
import type { Customer } from '@/lib/types';

export function StopButton({ c, name, path }: { c: Customer; name: string; path: string }) {
  const action = useAction();
  const allow = async () => {
    if (await ask(`Let ${name} send again?`, 'They can send as soon as you confirm.', { yes: 'Allow sending' })) action.mutate({ path: `${path}/unblock`, message: `${name} can send again` });
  };
  const stop = async () => {
    const reason = await askText(`Stop ${name} from sending?`, 'They can still sign in and see old transfers. They cannot send money until you allow it again.', { yes: 'Stop sending', danger: true, input: 'Why? Only admins see this' });
    if (reason) action.mutate({ path: `${path}/block`, body: { reason }, message: `${name} cannot send now` });
  };
  if (c.blocked) return <Button variant="card" disabled={action.isPending} onClick={allow}><LineIcon name="check" />Allow sending</Button>;
  return <Button variant="card" className="text-destructive" disabled={action.isPending} onClick={stop}><LineIcon name="stop" />Stop sending</Button>;
}
