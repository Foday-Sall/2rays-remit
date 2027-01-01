// Signing in with Google or Apple, and where each person goes next.
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useStore } from '../../store';
import { signInWithGoogle, signInWithApple, resumeSignIn } from '../../services/signin/socialSignIn';
import { savedProfileName } from '../../services/account/legalProfile';
import { serverPinDigits } from '../../services/pin/serverPin';

export default function useSignIn() {
  const nav = useNavigation();
  const { dispatch, state } = useStore();
  const [busy, setBusy] = useState(null);

  const finish = async (result) => {
    const name = result.name || state.profile?.name || '';
    const auth = { method: result.method, userId: result.userId, name, email: result.email, at: new Date().toISOString() };
    if (state.pinSet || state.pin) {
      dispatch({ type: 'AUTH_USER', auth });
      nav.reset({ index: 0, routes: [{ name: 'Main' }] });
      return;
    }
    // Someone who already gave their details on another phone is not asked again.
    let savedName = null;
    let digits = null;
    try {
      savedName = await savedProfileName();
      if (savedName) digits = await serverPinDigits();
    } catch (e) {
      return Alert.alert('Sign-in failed', e.message);
    }
    if (savedName) {
      return nav.navigate(digits ? 'EnterPin' : 'CreatePin', { profile: { name: savedName }, auth, digits });
    }
    nav.navigate('LegalDetails', { name, auth });
  };

  const run = async (method, signIn) => {
    if (busy) return;
    setBusy(method);
    const result = await signIn();
    if (result.ok) await finish(result);
    else if (!result.canceled) Alert.alert('Sign-in failed', result.message);
    setBusy(null);
  };

  useEffect(() => {
    if (state.hydrated) run('google', async () => (await resumeSignIn()) || { ok: false, canceled: true });
    // once, after the saved state is back
  }, [state.hydrated]);

  return { busy, google: () => run('google', signInWithGoogle), apple: () => run('apple', signInWithApple) };
}
