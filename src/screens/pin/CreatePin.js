import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinLogo from '../../components/pin/PinLogo';
import PinEntry from '../../components/pin/PinEntry';
import { PIN_DIGITS } from '../../utils/pinLength';

export default function CreatePin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, auth, old } = route.params || {}; // old: the 4-digit PIN to replace
  const [pin, setPin] = useState('');
  useEffect(() => {
    if (pin.length === PIN_DIGITS) {
      nav.navigate('ConfirmPin', { profile, pin, auth, old });
      setPin('');
    }
  }, [pin, profile, auth, old, nav]);
  return (
    <PinLayout showBack={!old}>
      <PinLogo />
      <PinEntry title={old ? 'Choose a 6-digit PIN' : 'Create your 6-digit PIN'} hint={old ? 'PINs are now 6 digits, to keep your account safer' : 'Used to unlock 2Rays'} value={pin} setValue={setPin} />
    </PinLayout>
  );
}
