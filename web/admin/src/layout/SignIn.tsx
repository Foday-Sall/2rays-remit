import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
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
    <main className="grid min-h-dvh place-items-center p-6">
      <Card className="w-full max-w-sm gap-5 text-center">
        <CardHeader className="justify-items-center">
          <img src="/admin/logo.png" alt="" width="72" height="72" className="mix-blend-multiply" />
          <CardTitle role="heading" aria-level={1} className="text-[23px] tracking-tight">2Rays Admin</CardTitle>
          <CardDescription>{note}</CardDescription>
        </CardHeader>
        <CardFooter><Button className="w-full" onClick={signIn}>{access ? 'Sign in' : 'Continue with Google'}</Button></CardFooter>
      </Card>
    </main>
  );
}
