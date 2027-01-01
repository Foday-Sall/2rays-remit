import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ask } from '@/components/confirm/confirm';
import { ConfirmDialog } from '@/components/confirm/ConfirmDialog';
import { IconDefs } from '@/components/icons/IconDefs';
import { Toaster } from '@/components/ui/sonner';
import { api } from '@/lib/api';
import { me } from '@/lib/queries';
import { Shell } from '@/layout/Shell';
import { leaveAccess, SignIn } from '@/layout/SignIn';

export function App() {
  const who = useQuery(me());
  const { data: signedOut } = useQuery({ queryKey: ['signedOut'], queryFn: () => null, staleTime: Infinity, gcTime: Infinity });
  const error = signedOut || who.error;
  const signOut = async () => {
    if (!await ask('Sign out?', 'You will need to sign in again to use 2Rays Admin.', { yes: 'Sign out', no: 'Stay', art: 'leave' })) return;
    const wait = toast.loading('Signing you out...');
    if (who.data?.access) {
      // The server forgets this login first, so a copied one is useless.
      try { await api('/admin/api/sign-out', 'POST', {}); } catch { return void toast.error('Could not sign out. Try again.', { id: wait }); }
      return leaveAccess();
    }
    await api('/api/auth/sign-out', 'POST', {}).catch(() => {});
    location.reload();
  };
  return (
    <>
      <IconDefs />
      {error ? <SignIn error={error} /> : who.data && <Shell me={who.data} onSignOut={signOut} />}
      <ConfirmDialog />
      <Toaster />
    </>
  );
}
