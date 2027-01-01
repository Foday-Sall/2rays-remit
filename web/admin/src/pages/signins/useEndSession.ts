import { ask } from '@/components/confirm/confirm';
import { useAction } from '@/hooks/useAction';
import { deviceOf } from '@/lib/device';
import type { Session } from '@/lib/types';

// Signs one phone or browser out.
export function useEndSession() {
  const action = useAction();
  const end = async (userId: string, s: Session, who = '') => {
    const device = deviceOf(s.user_agent).name;
    if (await ask(`Sign ${who ? `${who} out of` : 'out'} ${device}?`, 'Only this one is signed out. Their others stay open.', { yes: 'Sign out' })) action.mutate({ path: `/admin/api/signins/people/${encodeURIComponent(userId)}/sign-out`, body: { sessionId: s.id }, message: `${device} was signed out` });
  };
  return { end, busy: action.isPending };
}
