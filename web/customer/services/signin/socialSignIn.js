// The browser goes to Google or Apple and comes back with a session cookie.
import { authClient } from '../../../../src/services/signin/authClient';

const PENDING = 'tworays_signin';

async function leaveFor(provider) {
  const here = `${window.location.origin}${window.location.pathname}`;
  window.sessionStorage.setItem(PENDING, provider);
  const { error } = await authClient.signIn.social({ provider, callbackURL: here, errorCallbackURL: here });
  if (!error) return { ok: false, canceled: true }; // the page is leaving
  window.sessionStorage.removeItem(PENDING);
  return { ok: false, message: error.message || 'Sign-in failed.' };
}

export const signInWithGoogle = () => leaveFor('google');
export const signInWithApple = () => leaveFor('apple');
export const forgetGoogleAccount = async () => {};

export const signInPending = () => !!window.sessionStorage.getItem(PENDING);

// Called once after coming back from Google or Apple.
export async function resumeSignIn() {
  const method = window.sessionStorage.getItem(PENDING);
  if (!method) return null;
  window.sessionStorage.removeItem(PENDING);
  const user = (await authClient.getSession()).data?.user;
  return user ? { ok: true, method, name: user.name, email: user.email, userId: user.id } : { ok: false, message: 'Sign-in was not completed.' };
}
