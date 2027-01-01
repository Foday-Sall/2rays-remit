// For a phone that has no copy of the PIN yet: the server checks it.
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinLogo from '../../components/pin/PinLogo';
import PinEntry from '../../components/pin/PinEntry';
import finishSignIn from '../../services/pin/finishSignIn';
import { useStore } from '../../store';
import { savePin } from '../../services/pin/pinVault';
import { checkServerPin } from '../../services/pin/serverPin';
import { failure as hapticFailure } from '../../utils/haptics';
import { PIN_DIGITS } from '../../utils/pinLength';
import { colors, fonts } from '../../theme';

const HINT = 'The PIN you already use for 2Rays';

export default function EnterPin() {
  const nav = useNavigation();
  const { profile, auth, digits = PIN_DIGITS } = useRoute().params;
  const { dispatch } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [hint, setHint] = useState(HINT);

  useEffect(() => {
    if (pin.length !== digits) return;
    (async () => {
      try {
        const res = await checkServerPin(pin);
        if (res.ok) {
          if (digits < PIN_DIGITS) return nav.replace('CreatePin', { profile, auth, old: pin });
          await savePin(pin);
          return finishSignIn({ dispatch, nav, profile, auth });
        }
        if (res.missing) return nav.replace('CreatePin', { profile, auth });
        hapticFailure();
        if (res.waitSeconds) setHint(`Too many tries. Try again in ${Math.ceil(res.waitSeconds / 60)} min`);
        else setError(true);
      } catch (e) {
        Alert.alert('Could not check your PIN', e.message);
      }
      setPin('');
    })();
  }, [pin, profile, auth, digits, dispatch, nav]);

  const type = (change) => { setError(false); setHint(HINT); setPin(change); };

  const forgot = () => nav.navigate('ForgotPin', { profile, auth });

  return (
    <PinLayout showBack>
      <PinLogo />
      <PinEntry title={`Enter your ${digits}-digit PIN`} digits={digits} hint={hint} value={pin} setValue={type} error={error} />
      <Pressable style={styles.forgot} onPress={forgot} hitSlop={8} accessibilityRole="button" accessibilityLabel="Forgot PIN">
        <Text style={styles.forgotText}>Forgot PIN?</Text>
      </Pressable>
    </PinLayout>
  );
}

const styles = StyleSheet.create({
  forgot: { paddingVertical: 12, paddingHorizontal: 24 },
  forgotText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
});
