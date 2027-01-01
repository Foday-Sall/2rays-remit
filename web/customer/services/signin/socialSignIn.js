// The browser goes to Google or Apple and comes back with a session cookie.
import { authClient } from '../../../../src/services/signin/authClient';
import { signInMessage } from '../../../../src/utils/errorText';

const PENDING = 'tworays_signin';
// Read at once, before the app changes the address.
const banned = new URLSearchParams(window.location.search).get('error') === 'BANNED_USER';

async function leaveFor(provider) {
  const here = `${window.location.origin}${window.location.pathname}`;
  window.sessionStorage.setItem(PENDING, provider);
  const { error } = await authClient.signIn.social({ provider, callbackURL: here, errorCallbackURL: here });
  if (!error) return { ok: false, canceled: true }; // the page is leaving
  window.sessionStorage.removeItem(PENDING);
  return { ok: false, message: signInMessage(error) };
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
  if (banned) return { ok: false, message: 'This account cannot sign in. Write to info@2raysremit.com.' };
  const user = (await authClient.getSession()).data?.user;
  return user ? { ok: true, method, name: user.name, email: user.email, userId: user.id } : { ok: false, message: 'Sign-in was not completed.' };
}
