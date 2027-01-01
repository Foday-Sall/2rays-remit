import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinLogo from '../../components/pin/PinLogo';
import PinEntry from '../../components/pin/PinEntry';
import { useStore } from '../../store';
import { savePin } from '../../services/pin/pinVault';
import { saveServerPin } from '../../services/pin/serverPin';
import finishSignIn from '../../services/pin/finishSignIn';
import { failure as hapticFailure } from '../../utils/haptics';
import { PIN_DIGITS } from '../../utils/pinLength';

export default function ConfirmPin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, pin, auth } = route.params || {};
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(false);
  const { dispatch } = useStore();
  useEffect(() => {
    if (confirm.length !== PIN_DIGITS) return;
    if (confirm === pin) {
      (async () => {
        try {
          await saveServerPin(confirm);
          await savePin(confirm);
        } catch (e) {
          Alert.alert('Could not save your PIN', e.message || 'Please try again.', [{ text: 'OK', onPress: () => setConfirm('') }], { cancelable: false });
          return;
        }
        return finishSignIn({ dispatch, nav, profile, auth });
      })();
    } else {
      setError(true);
      hapticFailure();
      Alert.alert('PINs do not match', 'Both entries must be the same 6 digits.', [{ text: 'Try again', onPress: () => { setConfirm(''); setError(false); } }], { cancelable: false });
    }
  }, [confirm, pin, profile, auth, dispatch, nav]);
  return (
    <PinLayout showBack>
      <PinLogo />
      <PinEntry title="Confirm your PIN" hint="Re-enter the same 6 digits" value={confirm} setValue={setConfirm} error={error} />
    </PinLayout>
  );
}
