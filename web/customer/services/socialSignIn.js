// Web sign-in: the browser goes to Google or Apple and comes back with a session cookie.
// Without a server (EXPO_PUBLIC_API_URL) or the Google key, it returns a demo account, like the phone.
import { authClient } from '../../../src/services/authClient';
import { API_URL } from '../../../src/services/config';

const PENDING = 'tworays_signin';
export const googleIsLive = Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);

const demo = (method) => ({ ok: true, demo: true, method, name: 'Demo User', email: `demo.${method}@example.com` });

async function leaveFor(provider) {
  const here = `${window.location.origin}${window.location.pathname}`;
  window.sessionStorage.setItem(PENDING, provider);
  const { error } = await authClient.signIn.social({ provider, callbackURL: here, errorCallbackURL: here });
  if (!error) return { ok: false, canceled: true }; // the page is leaving
  window.sessionStorage.removeItem(PENDING);
  return { ok: false, message: error.message || 'Sign-in failed.' };
}

export const signInWithGoogle = async () => (googleIsLive && API_URL ? leaveFor('google') : demo('google'));
export const signInWithApple = async () => (API_URL ? leaveFor('apple') : demo('apple'));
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
