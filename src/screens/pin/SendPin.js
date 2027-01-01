// Asks for the PIN before money is sent, when it was not given a short while ago.
import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinLogo from '../../components/pin/PinLogo';
import PinEntry from '../../components/pin/PinEntry';
import { checkServerPin } from '../../services/pin/serverPin';
import { failure as hapticFailure } from '../../utils/haptics';
import { PIN_DIGITS } from '../../utils/pinLength';

const HINT = 'Then tap Pay again';

export default function SendPin() {
  const nav = useNavigation();
  const { digits = PIN_DIGITS } = useRoute().params || {};
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [hint, setHint] = useState(HINT);

  // An account without a saved PIN gets one by signing in again.
  useEffect(() => {
    if (digits !== null) return;
    Alert.alert('Set your PIN first', 'Log out and sign in again to set your PIN.', [{ text: 'OK', onPress: () => nav.goBack() }], { cancelable: false });
  }, [digits, nav]);

  useEffect(() => {
    if (pin.length !== digits) return;
    (async () => {
      try {
        const res = await checkServerPin(pin);
        if (res.ok) return nav.goBack();
        hapticFailure();
        if (res.waitSeconds) setHint(`Too many tries. Try again in ${Math.ceil(res.waitSeconds / 60)} min`);
        else setError(true);
      } catch (e) {
        Alert.alert('Could not check your PIN', e.message);
      }
      setPin('');
    })();
  }, [pin, digits, nav]);

  const type = (change) => { setError(false); setHint(HINT); setPin(change); };

  return (
    <PinLayout showBack>
      <PinLogo />
      <PinEntry title="Enter your PIN to send" digits={digits || PIN_DIGITS} hint={hint} value={pin} setValue={type} error={error} />
    </PinLayout>
  );
}
