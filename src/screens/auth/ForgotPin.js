// A new secret code, proven by a 6-digit code emailed to the account. Opened by "Forgot PIN?" and from Settings,
// so nobody has to log out to change it.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Text, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { PinLayout, PinLogo, finishSignIn } from './PinScreens';
import Keypad from '../../components/ui/Keypad';
import PinDots from '../../components/ui/PinDots';
import { useStore } from '../../store';
import { savePin } from '../../services/pinVault';
import { sendPinCode, checkPinCode, resetPin } from '../../services/serverPin';
import { API_URL } from '../../services/config';
import { failure as hapticFailure } from '../../utils/haptics';
import { colors, fonts } from '../../theme';

const TITLES = { code: 'Check your email', new: 'Choose a new 4-digit PIN', again: 'Confirm your PIN' };
const EXPIRED = 'That code has expired. Tap "Send a new code".';

export default function ForgotPin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, auth } = route.params || {}; // only when signing in on a new phone
  const fromSettings = route.name === 'ResetPin';
  const { state, dispatch } = useStore();
  // Demo sign-ins have no server account and no email.
  const demo = !API_URL || String(auth?.userId || state.auth?.userId).startsWith('demo-');
  const [step, setStep] = useState(demo ? 'new' : 'code');
  const [typed, setTyped] = useState('');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const busy = useRef(false);
  const length = step === 'code' ? 6 : 4;

  const send = useCallback(async () => {
    setError('');
    setTyped('');
    try {
      setSentTo((await sendPinCode()).sentTo);
      setStep('code');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { if (!demo) send(); }, [demo, send]);

  const save = async () => {
    if (!demo) {
      const res = await resetPin(code, pin);
      if (!res.ok) {
        setStep('code');
        return setError(res.expired ? EXPIRED : 'Wrong code. Try again.');
      }
    }
    await savePin(pin);
    if (profile) return finishSignIn({ dispatch, nav, profile, auth });
    dispatch({ type: 'PIN_OK' });
    dispatch({ type: 'SET_PIN' });
    if (!fromSettings) return nav.reset({ index: 0, routes: [{ name: 'Main' }] });
    Alert.alert('PIN updated', 'Your new 4-digit PIN is saved.', [{ text: 'Done', onPress: () => nav.goBack() }], { cancelable: false });
  };

  const done = async (value) => {
    if (busy.current) return;
    busy.current = true;
    try {
      if (step === 'code') {
        const res = await checkPinCode(value);
        if (res.ok) { setCode(value); setStep('new'); }
        else { hapticFailure(); setError(res.expired ? EXPIRED : 'Wrong code. Try again.'); }
      } else if (step === 'new') {
        setPin(value);
        setStep('again');
      } else if (value === pin) {
        await save();
      } else {
        hapticFailure();
        setError('The two PINs did not match. Choose again.');
        setStep('new');
      }
    } catch (e) {
      setError(e.message || 'Check your connection and try again.');
    }
    setTyped('');
    busy.current = false;
  };

  const digit = (d) => {
    if (busy.current || typed.length >= length) return;
    const value = typed + d;
    setError('');
    setTyped(value);
    if (value.length === length) done(value);
  };

  const hint = step === 'code' ? (sentTo ? `Enter the 6-digit code we sent to ${sentTo}` : 'Sending a code to your email...')
    : step === 'new' ? 'Used to unlock 2Rays and confirm transfers' : 'Re-enter the same 4 digits';

  return (
    <PinLayout showBack compact>
      <PinLogo />
      <Text style={styles.title}>{TITLES[step]}</Text>
      <PinDots count={length} filled={typed.length} error={!!error} />
      <Text style={[styles.hint, error && styles.error]} accessibilityLiveRegion="polite">{error || hint}</Text>
      <Keypad onDigit={digit} onBackspace={() => setTyped((now) => now.slice(0, -1))} />
      {step === 'code' ? (
        <Pressable style={styles.again} onPress={send} hitSlop={8} accessibilityRole="button" accessibilityLabel="Send a new code">
          <Text style={styles.againText}>Send a new code</Text>
        </Pressable>
      ) : null}
    </PinLayout>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.regular, fontSize: 28, lineHeight: 35, color: colors.inkDark, textAlign: 'center', marginBottom: 30 },
  hint: { minHeight: 36, maxWidth: 320, marginTop: 15, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.grayBlue, textAlign: 'center' },
  error: { color: colors.brandRed },
  again: { paddingVertical: 12, paddingHorizontal: 24 },
  againText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
});
