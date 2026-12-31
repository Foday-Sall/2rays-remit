import { useQuery } from '@tanstack/react-query';
import { ConfirmDialog } from '@/components/confirm/ConfirmDialog';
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
    if (who.data?.access) return leaveAccess();
    await api('/api/auth/sign-out', 'POST', {}).catch(() => {});
    location.reload();
  };
  return (
    <>
      {error ? <SignIn error={error} /> : who.data && <Shell me={who.data} onSignOut={signOut} />}
      <ConfirmDialog />
      <Toaster />
    </>
  );
}
