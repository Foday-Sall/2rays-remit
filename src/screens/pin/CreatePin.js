import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinLogo from '../../components/pin/PinLogo';
import PinEntry from '../../components/pin/PinEntry';
import { PIN_DIGITS } from '../../utils/pinLength';

export default function CreatePin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, auth } = route.params || {};
  const [pin, setPin] = useState('');
  useEffect(() => {
    if (pin.length === PIN_DIGITS) {
      nav.navigate('ConfirmPin', { profile, pin, auth });
      setPin('');
    }
  }, [pin, profile, auth, nav]);
  return (
    <PinLayout showBack>
      <PinLogo />
      <PinEntry title="Create your 6-digit PIN" hint="Used to unlock 2Rays" value={pin} setValue={setPin} />
    </PinLayout>
  );
}
