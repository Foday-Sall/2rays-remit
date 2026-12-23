// A returning account on a phone that has no copy of its PIN: the server checks it.
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import RemitLogo from '../../components/brand/RemitLogo';
import { PinLayout, PinEntry, finishSignIn } from './PinScreens';
import { useStore } from '../../store';
import { savePin } from '../../services/pinVault';
import { checkServerPin, deleteServerPin } from '../../services/serverPin';
import { failure as hapticFailure } from '../../utils/haptics';
import { colors, fonts } from '../../theme';

const HINT = 'The PIN you already use for 2Rays';

export default function EnterPin() {
  const nav = useNavigation();
  const { profile, auth } = useRoute().params;
  const { dispatch } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [hint, setHint] = useState(HINT);

  useEffect(() => {
    if (pin.length !== 4) return;
    (async () => {
      try {
        const res = await checkServerPin(pin);
        if (res.ok) {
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
  }, [pin, profile, auth, dispatch, nav]);

  const type = (change) => { setError(false); setHint(HINT); setPin(change); };

  // They have just signed in, which is the proof needed to choose a new PIN.
  const forgot = () => Alert.alert('Forgot PIN?', 'Create a new one for your account.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'New PIN', onPress: () => deleteServerPin().then(() => nav.replace('CreatePin', { profile, auth }), (e) => Alert.alert('Could not reset your PIN', e.message)) },
  ]);

  return (
    <PinLayout showBack>
      <RemitLogo width={146} height={162} style={styles.logo} />
      <PinEntry title="Enter your 4-digit PIN" hint={hint} value={pin} setValue={type} error={error} />
      <Pressable style={styles.forgot} onPress={forgot} hitSlop={8} accessibilityRole="button" accessibilityLabel="Forgot PIN">
        <Text style={styles.forgotText}>Forgot PIN?</Text>
      </Pressable>
    </PinLayout>
  );
}

const styles = StyleSheet.create({
  logo: { marginBottom: 22 },
  forgot: { paddingVertical: 12, paddingHorizontal: 24 },
  forgotText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
});
