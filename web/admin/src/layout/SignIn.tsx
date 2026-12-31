import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';

export const leaveAccess = () => location.assign('/cdn-cgi/access/logout');

// Behind Cloudflare Access the sign-in is Cloudflare's. Without it, Google's.
export function SignIn({ error }: { error: Error }) {
  const access = error instanceof ApiError && !!error.access;
  const note = error.message !== 'Please sign in.' ? error.message : access ? 'Sign in through Cloudflare to continue.' : 'Sign in with your admin Google account.';
  const signIn = async () => {
    if (access) return leaveAccess();
    try {
      await api('/api/auth/sign-out', 'POST', {}).catch(() => {});
      const { url } = await api<{ url: string }>('/api/auth/sign-in/social', 'POST', { provider: 'google', callbackURL: `${location.origin}/admin/` });
      location.assign(url);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not sign in.'); }
  };
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-3 p-6 text-center">
      <img src="/admin/logo.png" alt="" width="72" height="72" className="mix-blend-multiply" />
      <h1 className="text-[23px] font-semibold tracking-tight">2Rays Admin</h1>
      <p className="mb-2 max-w-[30ch] text-muted-foreground">{note}</p>
      <Button onClick={signIn}>{access ? 'Sign in' : 'Continue with Google'}</Button>
    </main>
  );
}
