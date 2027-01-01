import { LineIcon } from '@/components/LineIcon';
import { ask, askText } from '@/components/confirm/confirm';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useAction } from '@/hooks/useAction';
import { gmd, ref, usd } from '@/lib/format';
import { STATUS, WALLETS } from '@/lib/words';
import type { Transfer } from '@/lib/types';

export function TransferActions({ t, to }: { t: Transfer; to: string }) {
  const action = useAction<{ status: string }>((r) => `${ref(t.id)}: ${(STATUS[r.status] || [r.status])[0]}`);
  const change = (path: string, body?: object) => action.mutate({ path: `/admin/api/transfers/${t.id}/${path}`, body });
  const send = async () => {
    if (await ask(`Send ${gmd(t.receive_gmd)}?`, `${WALLETS[t.channel] || t.channel} · ${to}`, { yes: 'Send' })) change('send');
  };
  const claim = async () => {
    if (await ask('Send it yourself?', 'The system stops trying to send this one. Only then move the money from your own wallet app.', { yes: 'I will send it' })) change('by-hand');
  };
  const byHand = async () => {
    const reference = await askText('Mark as completed', `Only after ${gmd(t.receive_gmd)} has reached ${to} from your own wallet app. The customer is told it was delivered.`, { yes: 'Mark completed', input: 'Receipt or transaction number' });
    if (reference) change('sent-by-hand', { reference });
  };
  const refund = async () => {
    const reason = await askText(`Refund ${usd(t.total_cents)}?`, 'The money goes back to the customer’s card. This cannot be undone.', { yes: 'Refund', danger: true, input: 'Why' });
    if (reason) change('refund', { reason });
  };
  if (!t.by_hand_at) {
    return (
      <>
        <Button disabled={action.isPending} onClick={send}>{action.isPending ? <Spinner /> : <LineIcon name="plane" />}Send with Waychit</Button>
        <Button variant="secondary" disabled={action.isPending} onClick={claim}><LineIcon name="check" />I will send it myself</Button>
        <Button variant="secondary" className="text-destructive" disabled={action.isPending} onClick={refund}><LineIcon name="back" />Refund</Button>
      </>
    );
  }
  return (
    <>
      <Button disabled={action.isPending} onClick={byHand}><LineIcon name="check" />I sent it</Button>
      <Button variant="secondary" disabled={action.isPending} onClick={() => change('automatic')}>Give back to automatic</Button>
    </>
  );
}
