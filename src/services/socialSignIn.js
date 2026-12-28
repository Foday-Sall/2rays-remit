// Google and Apple sign-in, both native: the phone gets its own token and our backend checks it.
// Without a server (EXPO_PUBLIC_API_URL) or the provider's key, it returns a demo account.
import { Platform } from 'react-native';
import { GoogleSignin, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { authClient } from './authClient';
import { API_URL } from './config';

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
export const googleIsLive = Boolean(GOOGLE_WEB_CLIENT_ID);

if (googleIsLive) GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });

// Hands the phone's own token to our backend, which checks it and starts the session.
async function startSession(provider, token) {
  if (!API_URL) return null;
  const { error } = await authClient.signIn.social({ provider, idToken: { token } });
  return error ? { ok: false, message: error.message || 'Sign-in failed.' } : null;
}

const demo = (method) => ({ ok: true, demo: true, method, name: 'Demo User', email: `demo.${method}@example.com` });

export async function signInWithGoogle() {
  if (!googleIsLive) return demo('google');
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return { ok: false, canceled: true };
    const failed = await startSession('google', response.data.idToken);
    if (failed) return failed;
    const { name, email, id } = response.data.user;
    return { ok: true, method: 'google', name, email, userId: id };
  } catch (error) {
    if (error?.code === statusCodes.IN_PROGRESS) return { ok: false, canceled: true };
    return { ok: false, message: error?.message || 'Google sign-in failed.' };
  }
}

// Without this Google signs the same person straight back in, so nobody could switch accounts after logging out.
export const forgetGoogleAccount = async () => { if (googleIsLive) await GoogleSignin.signOut(); };

// Android has no Apple sheet, so it signs in on Apple's web page and returns to the app.
async function appleOnTheWeb() {
  const { error } = await authClient.signIn.social({ provider: 'apple', callbackURL: '/' });
  if (error) return { ok: false, message: error.message || 'Apple sign-in failed.' };
  const user = (await authClient.getSession()).data?.user;
  return user ? { ok: true, method: 'apple', name: user.name, email: user.email, userId: user.id } : { ok: false, canceled: true };
}

export async function signInWithApple() {
  if (!API_URL) return demo('apple');
  try {
    if (Platform.OS !== 'ios') return await appleOnTheWeb();
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    const failed = await startSession('apple', credential.identityToken);
    if (failed) return failed;
    const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ');
    return { ok: true, method: 'apple', name, email: credential.email, userId: credential.user };
  } catch (error) {
    if (error?.code === 'ERR_REQUEST_CANCELED') return { ok: false, canceled: true };
    return { ok: false, message: error?.message || 'Apple sign-in failed.' };
  }
}

// Only the web leaves the app to sign in, so there is never anything to resume here.
export const signInPending = () => false;
export const resumeSignIn = async () => null;
