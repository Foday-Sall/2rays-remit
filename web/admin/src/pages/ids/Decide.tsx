import { LineIcon } from '@/components/LineIcon';
import { ask, askText } from '@/components/confirm/confirm';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/useAction';
import type { IdRow } from '@/lib/types';

export function Decide({ k, name }: { k: IdRow; name: string }) {
  const action = useAction();
  const decide = (decision: string, message: string, body?: object) => action.mutate({ path: `/admin/api/kyc/${encodeURIComponent(k.user_id)}/${decision}`, body, message });
  const approve = async () => {
    if (await ask(`Approve ${name}?`, 'The name and birth date match the ID, and the selfie is the same person.', { yes: 'Approve' })) decide('approve', `${name} is verified`, { submittedAt: k.submitted_at });
  };
  const reject = async () => {
    const reason = await askText(`Reject ${name}?`, 'They see this reason and can send new photos.', { yes: 'Reject', danger: true, input: 'Reason' });
    if (reason) decide('reject', `${name} was asked to try again`, { reason });
  };
  return (
    <>
      {k.status === 'pending' && <Button disabled={action.isPending} onClick={approve}><LineIcon name="check" />Approve</Button>}
      {k.status !== 'rejected' && <Button variant="secondary" className="text-destructive" disabled={action.isPending} onClick={reject}><LineIcon name="stop" />{k.status === 'approved' ? 'Withdraw approval' : 'Reject'}</Button>}
    </>
  );
}
