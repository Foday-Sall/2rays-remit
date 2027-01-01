import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinLogo from '../../components/pin/PinLogo';
import PinEntry from '../../components/pin/PinEntry';
import { useStore } from '../../store';
import { savePin } from '../../services/pin/pinVault';
import { makePinLonger, saveServerPin } from '../../services/pin/serverPin';
import finishSignIn from '../../services/pin/finishSignIn';
import { failure as hapticFailure } from '../../utils/haptics';
import { PIN_DIGITS } from '../../utils/pinLength';

export default function ConfirmPin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, pin, auth, old } = route.params || {};
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(false);
  const { dispatch, state } = useStore();
  useEffect(() => {
    if (confirm.length !== PIN_DIGITS) return;
    if (confirm === pin) {
      (async () => {
        try {
          if (old) {
            const res = await makePinLonger(old, confirm);
            // The PIN was already changed on another device, so that one is asked for.
            if (!res.ok) return nav.reset({ index: 0, routes: [{ name: 'EnterPin', params: { profile: state.profile, auth: state.auth, digits: res.digits || PIN_DIGITS } }] });
          } else await saveServerPin(confirm);
          await savePin(confirm);
        } catch (e) {
          Alert.alert('Could not save your PIN', e.message || 'Please try again.', [{ text: 'OK', onPress: () => setConfirm('') }], { cancelable: false });
          return;
        }
        if (old && !profile) return nav.reset({ index: 0, routes: [{ name: 'Main' }] });
        return finishSignIn({ dispatch, nav, profile, auth });
      })();
    } else {
      setError(true);
      hapticFailure();
      Alert.alert('PINs do not match', 'Both entries must be the same 6 digits.', [{ text: 'Try again', onPress: () => { setConfirm(''); setError(false); } }], { cancelable: false });
    }
  }, [confirm, pin, profile, auth, old, dispatch, nav]);
  return (
    <PinLayout showBack>
      <PinLogo />
      <PinEntry title="Confirm your PIN" hint="Re-enter the same 6 digits" value={confirm} setValue={setConfirm} error={error} />
    </PinLayout>
  );
}
