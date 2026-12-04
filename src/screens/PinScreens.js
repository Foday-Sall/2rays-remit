import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, Pressable, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import RemitLogo from '../components/RemitLogo';
import Keypad from '../components/Keypad';
import PinDots from '../components/PinDots';
import { useStore } from '../store';
import { savePin, verifyPin } from '../lib/pinVault';
import { failure as hapticFailure } from '../lib/haptics';
import { colors, fonts } from '../theme';

function PinLayout({ children, showBack, compact = false }) {
  const nav = useNavigation();
  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={[styles.content, compact && styles.contentCompact]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {showBack ? (
          <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        ) : null}
        {children}
      </ScrollView></FadeIn>
    </Page>
  );
}

function PinEntry({ title, hint, value, setValue, error, leftAux, leftAuxPress, leftAuxLabel }) {
  return (
    <>
      <Text style={styles.title}>{title}</Text>
      <PinDots filled={value.length} error={error} />
      <Text style={[styles.hint, error && styles.errorText]}>{error ? 'Wrong PIN — try again' : hint}</Text>
      <Keypad
        onDigit={(digit) => setValue((current) => (current + digit).slice(0, 4))}
        onBackspace={() => setValue((current) => current.slice(0, -1))}
        leftAux={leftAux}
        leftAuxPress={leftAuxPress}
        leftAuxLabel={leftAuxLabel}
      />
    </>
  );
}

export function CreatePin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, auth } = route.params || {};
  const [pin, setPin] = useState('');
  useEffect(() => {
    if (pin.length === 4) {
      nav.navigate('ConfirmPin', profile ? { profile, pin, auth } : { pin, changeMode: true });
      setPin('');
    }
  }, [pin, profile, auth, nav]);
  return (
    <PinLayout showBack>
      <RemitLogo width={146} height={162} style={styles.logo} />
      <PinEntry title="Create your 4-digit PIN" hint="Used to unlock 2Rays and confirm transfers" value={pin} setValue={setPin} />
    </PinLayout>
  );
}

export function ConfirmPin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, pin, auth, changeMode } = route.params || {};
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(false);
  const { dispatch } = useStore();
  useEffect(() => {
    if (confirm.length !== 4) return;
    if (confirm === pin) {
      (async () => {
        try {
          await savePin(confirm);
        } catch (e) {
          Alert.alert('Could not save your PIN', 'Please try again.', [{ text: 'OK', onPress: () => setConfirm('') }]);
          return;
        }
        if (changeMode) {
          dispatch({ type: 'SET_PIN' });
          Alert.alert('PIN updated', 'Your new 4-digit PIN is saved.', [{ text: 'Done', onPress: () => nav.popToTop() }]);
        } else {
          dispatch({ type: 'REGISTER', profile, auth });
          nav.reset({ index: 0, routes: [{ name: 'Main' }] });
        }
        setConfirm('');
      })();
    } else {
      setError(true);
      hapticFailure();
      Alert.alert('PINs do not match', 'Both entries must be the same 4 digits.', [{ text: 'Try again', onPress: () => { setConfirm(''); setError(false); } }]);
    }
  }, [confirm, pin, profile, auth, changeMode, dispatch, nav]);
  return (
    <PinLayout showBack>
      <RemitLogo width={146} height={162} style={styles.logo} />
      <PinEntry title="Confirm your PIN" hint="Re-enter the same 4 digits" value={confirm} setValue={setConfirm} error={error} />
    </PinLayout>
  );
}

export function Unlock() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [now, setNow] = useState(Date.now());
  const lockedFor = Math.max(0, Math.ceil(((state.lockUntil || 0) - now) / 1000));
  const locked = lockedFor > 0;
  const forgot = () => Alert.alert('Forgot PIN?', 'This demo stores your PIN on the device only. To reset it, log out and register again.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: () => { dispatch({ type: 'LOGOUT' }); nav.reset({ index: 0, routes: [{ name: 'Welcome' }] }); } },
  ]);
  useEffect(() => {
    if (!locked) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [locked]);
  useEffect(() => {
    if (pin.length !== 4 || locked) return undefined;
    let cancelled = false;
    (async () => {
      let ok = false;
      try { ok = await verifyPin(pin); } catch (e) { ok = false; }
      if (!ok && state.pin) ok = pin === state.pin; // only if migration to secure storage failed
      if (cancelled) return;
      if (ok) {
        dispatch({ type: 'PIN_OK' });
        nav.reset({ index: 0, routes: [{ name: 'Main' }] });
      } else {
        dispatch({ type: 'PIN_FAIL' });
        hapticFailure();
        setNow(Date.now());
        setError(true);
        setTimeout(() => { setPin(''); setError(false); }, 650);
      }
    })();
    return () => { cancelled = true; };
  }, [pin, state.pin, locked, nav, dispatch]);
  return (
    <PinLayout compact>
      <RemitLogo width={176} height={196} style={styles.unlockLogo} />
      <Text style={styles.unlockTitle}>Your secret code is required to unlock 2Rays Remit</Text>
      <PinDots filled={pin.length} error={error} />
      <Text style={styles.unlockHint} accessibilityLiveRegion="polite">
        {locked ? `Too many tries. Try again in ${lockedFor >= 60 ? `${Math.ceil(lockedFor / 60)} min` : `${lockedFor}s`}` : error ? 'Wrong PIN — try again' : ' '}
      </Text>
      <Keypad onDigit={(digit) => { if (!locked) setPin((current) => (current + digit).slice(0, 4)); }} onBackspace={() => setPin((current) => current.slice(0, -1))} leftAux="FORGOT?" leftAuxPress={forgot} leftAuxLabel="Forgot PIN" />
    </PinLayout>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 18, paddingTop: 26, paddingBottom: 12 },
  contentCompact: { paddingTop: 34 },
  back: { position: 'absolute', top: 6, left: 18, zIndex: 2, width: 48, height: 48, justifyContent: 'center' },
  backText: { fontFamily: fonts.regular, color: '#111111', fontSize: 40, lineHeight: 50 },
  logo: { marginBottom: 22 },
  unlockLogo: { marginBottom: 18 },
  title: { fontFamily: fonts.regular, fontSize: 28, lineHeight: 35, color: '#111111', textAlign: 'center', marginBottom: 30 },
  hint: { minHeight: 20, marginTop: 15, marginBottom: 0, fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, textAlign: 'center' },
  unlockTitle: { maxWidth: 350, fontFamily: fonts.regular, fontSize: 20, lineHeight: 27, color: '#111111', textAlign: 'center', marginBottom: 26 },
  unlockHint: { minHeight: 20, fontFamily: fonts.regular, fontSize: 13, color: colors.brandRed, marginTop: 12 },
  errorText: { color: colors.brandRed },
});
