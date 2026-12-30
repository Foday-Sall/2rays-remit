import { Alert } from 'react-native';
import { canUseFingerprint, askFingerprint } from './fingerprint';

// Once the PIN is set or matched: offer the fingerprint, then open the app.
export default async function finishSignIn({ dispatch, nav, profile, auth }) {
  const finish = (on) => {
    dispatch({ type: 'REGISTER', profile, auth });
    dispatch({ type: 'SET_FINGERPRINT', on });
    nav.reset({ index: 0, routes: [{ name: 'Main' }] });
  };
  if (!(await canUseFingerprint())) return finish(true);
  Alert.alert('Unlock with your fingerprint?', 'Open 2Rays with your fingerprint or Face ID. Your PIN still works.', [
    { text: 'Not now', style: 'cancel', onPress: () => finish(false) },
    { text: 'Turn on', onPress: async () => finish(await askFingerprint('Turn on fingerprint unlock')) },
  ], { cancelable: false });
}
