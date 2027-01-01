// The phone gets a token and our server checks it.
import { Platform } from 'react-native';
import { GoogleSignin, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { authClient } from './authClient';
import { signInMessage } from '../../utils/errorText';

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

if (GOOGLE_WEB_CLIENT_ID) GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });

async function startSession(provider, token) {
  const { error } = await authClient.signIn.social({ provider, idToken: { token } });
  return error ? { ok: false, message: signInMessage(error) } : null;
}

export async function signInWithGoogle() {
  if (!GOOGLE_WEB_CLIENT_ID) return { ok: false, message: 'Google sign-in is not set up in this build.' };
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
    return { ok: false, message: 'Google sign-in failed. Please try again.' };
  }
}

// Without this Google signs the same person straight back in, so nobody could switch accounts after logging out.
export const forgetGoogleAccount = async () => { if (GOOGLE_WEB_CLIENT_ID) await GoogleSignin.signOut(); };

// Android has no Apple sheet, so it signs in on Apple's web page and returns to the app.
async function appleOnTheWeb() {
  const { error } = await authClient.signIn.social({ provider: 'apple', callbackURL: '/' });
  if (error) return { ok: false, message: signInMessage(error) };
  const user = (await authClient.getSession()).data?.user;
  return user ? { ok: true, method: 'apple', name: user.name, email: user.email, userId: user.id } : { ok: false, canceled: true };
}

export async function signInWithApple() {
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
    return { ok: false, message: 'Apple sign-in failed. Please try again.' };
  }
}

// Only the web leaves the app to sign in, so there is never anything to resume here.
export const signInPending = () => false;
export const resumeSignIn = async () => null;
