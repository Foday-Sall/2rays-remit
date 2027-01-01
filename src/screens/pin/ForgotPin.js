import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Text, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinLogo from '../../components/pin/PinLogo';
import finishSignIn from '../../services/pin/finishSignIn';
import Keypad from '../../components/ui/Keypad';
import PinDots from '../../components/pin/PinDots';
import useCountdown from '../../hooks/useCountdown';
import { useStore } from '../../store';
import { savePin } from '../../services/pin/pinVault';
import { sendPinCode, checkPinCode, resetPin } from '../../services/pin/serverPin';
import { failure as hapticFailure } from '../../utils/haptics';
import { PIN_DIGITS } from '../../utils/pinLength';
import { colors, fonts } from '../../theme';

const TITLES = { code: 'Check your email', new: 'Choose a new 6-digit PIN', again: 'Confirm your PIN' };
const EXPIRED = 'That code has expired. Tap "Send a new code".';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function ForgotPin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, auth } = route.params || {}; // only when signing in on a new phone
  const fromSettings = route.name === 'ResetPin';
  const { dispatch } = useStore();
  const [step, setStep] = useState('code');
  const [typed, setTyped] = useState('');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const busy = useRef(false);
  const [wait, startWait] = useCountdown();
  const length = step === 'code' ? 6 : PIN_DIGITS;

  const send = useCallback(async () => {
    setError('');
    setTyped('');
    try {
      const res = await sendPinCode();
      setSentTo(res.sentTo);
      startWait(res.waitSeconds);
      setStep('code');
    } catch (e) {
      // Too soon: the code already sent still works, so the countdown says enough.
      if (e.body?.waitSeconds) {
        setSentTo(e.body.sentTo);
        startWait(e.body.waitSeconds);
      } else setError(e.message);
    }
  }, [startWait]);

  useEffect(() => { send(); }, [send]);

  const save = async () => {
    const res = await resetPin(code, pin);
    if (!res.ok) {
      setStep('code');
      return setError(res.expired ? EXPIRED : 'Wrong code. Try again.');
    }
    await savePin(pin);
    if (profile) return finishSignIn({ dispatch, nav, profile, auth });
    dispatch({ type: 'PIN_OK' });
    dispatch({ type: 'SET_PIN' });
    if (!fromSettings) return nav.reset({ index: 0, routes: [{ name: 'Main' }] });
    Alert.alert('PIN updated', 'Your new 6-digit PIN is saved.', [{ text: 'Done', onPress: () => nav.goBack() }], { cancelable: false });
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
    : step === 'new' ? 'Used to unlock 2Rays' : 'Re-enter the same 6 digits';

  return (
    <PinLayout showBack compact>
      <PinLogo />
      <Text style={styles.title} accessibilityRole="header">{TITLES[step]}</Text>
      <PinDots count={length} filled={typed.length} error={!!error} />
      <Text style={[styles.hint, error && styles.error]} accessibilityLiveRegion="polite">{error || hint}</Text>
      <Keypad onDigit={digit} onBackspace={() => setTyped((now) => now.slice(0, -1))} />
      {step === 'code' ? (
        <Pressable style={styles.again} onPress={send} disabled={wait > 0} hitSlop={8} accessibilityRole="button" accessibilityState={{ disabled: wait > 0 }}>
          <Text style={[styles.againText, wait > 0 && styles.waiting]}>{wait ? `Send a new code in ${clock(wait)}` : 'Send a new code'}</Text>
        </Pressable>
      ) : null}
    </PinLayout>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.regular, fontSize: 28, lineHeight: 35, color: colors.inkDark, textAlign: 'center', marginBottom: 30 },
  hint: { minHeight: 36, maxWidth: 320, marginTop: 15, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.grayBlue, textAlign: 'center' },
  error: { color: colors.error },
  again: { paddingVertical: 12, paddingHorizontal: 24 },
  againText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  waiting: { fontFamily: fonts.regular, color: colors.grayBlue },
});
