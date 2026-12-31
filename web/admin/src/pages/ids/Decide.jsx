import { ask } from '@/components/confirm/confirm';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/useAction';

export function Decide({ k, name }) {
  const action = useAction();
  const decide = (decision, message, body) => action.mutate({ path: `/admin/api/kyc/${encodeURIComponent(k.user_id)}/${decision}`, body, message });
  const approve = async () => {
    if (await ask(`Approve ${name}?`, 'The name and birth date match the ID, and the selfie is the same person.', { yes: 'Approve' })) decide('approve', `${name} is verified`);
  };
  const reject = async () => {
    const reason = await ask(`Reject ${name}?`, 'They see this reason and can send new photos.', { yes: 'Reject', danger: true, input: 'Reason' });
    if (reason) decide('reject', `${name} was asked to try again`, { reason });
  };
  return (
    <>
      {k.status === 'pending' && <Button disabled={action.isPending} onClick={approve}>Approve</Button>}
      {k.status !== 'rejected' && <Button variant="secondary" className="text-destructive" disabled={action.isPending} onClick={reject}>{k.status === 'approved' ? 'Withdraw approval' : 'Reject'}</Button>}
    </>
  );
}
