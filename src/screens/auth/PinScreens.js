import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, Pressable, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn, useResponsive } from '../../components/ui/Motion';
import { useAppWindow } from '../../platform/window';
import RemitLogo from '../../components/brand/RemitLogo';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Keypad from '../../components/ui/Keypad';
import PinDots from '../../components/ui/PinDots';
import { useStore } from '../../store';
import { savePin } from '../../services/pinVault';
import { saveServerPin, deleteServerPin } from '../../services/serverPin';
import { canUseFingerprint, askFingerprint } from '../../services/fingerprint';
import usePinCheck from '../../hooks/usePinCheck';
import { failure as hapticFailure } from '../../utils/haptics';
import { colors, fonts } from '../../theme';

// A laptop card is shorter than a phone, and the side menu already shows the logo.
export function PinLogo() {
  const { big, menu } = useAppWindow();
  if (menu) return null;
  return <RemitLogo width={big ? 96 : 146} height={big ? 107 : 162} style={styles.logo} />;
}

export function PinLayout({ children, showBack, compact = false }) {
  const nav = useNavigation();
  const { big, menu } = useAppWindow();
  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      {menu ? <ScreenHeader title="Reset secret code" style={styles.menuHeader} /> : null}
      <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={[styles.content, compact && styles.contentCompact, big && styles.contentBig]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {showBack && !menu ? (
          <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        ) : null}
        {children}
      </ScrollView></FadeIn>
    </Page>
  );
}

export function PinEntry({ title, hint, value, setValue, error, leftAux, leftAuxPress, leftAuxLabel }) {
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

// Last step of signing in: offer fingerprint, save the account on this phone, open the app.
export async function finishSignIn({ dispatch, nav, profile, auth }) {
  const finish = (on) => {
    dispatch({ type: 'REGISTER', profile, auth });
    dispatch({ type: 'SET_FINGERPRINT', on });
    nav.reset({ index: 0, routes: [{ name: 'Main' }] });
  };
  if (!(await canUseFingerprint())) return finish(true);
  Alert.alert('Unlock with your fingerprint?', 'Open 2Rays with your fingerprint or Face ID. Your PIN still works.', [
    { text: 'Not now', style: 'cancel', onPress: () => finish(false) },
    { text: 'Turn on', onPress: async () => finish(await askFingerprint('Turn on fingerprint unlock')) },
  ], { cancelable: false });
}

export function CreatePin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, auth } = route.params || {};
  const [pin, setPin] = useState('');
  useEffect(() => {
    if (pin.length === 4) {
      if (profile) nav.navigate('ConfirmPin', { profile, pin, auth }); else nav.navigate('ResetPinConfirm', { pin, changeMode: true });
      setPin('');
    }
  }, [pin, profile, auth, nav]);
  return (
    <PinLayout showBack>
      <PinLogo />
      <PinEntry title={profile ? 'Create your 4-digit PIN' : 'Choose a new 4-digit PIN'} hint="Used to unlock 2Rays and confirm transfers" value={pin} setValue={setPin} />
    </PinLayout>
  );
}

export function ConfirmPin() {
  const nav = useNavigation();
  const route = useRoute();
  const { profile, pin, auth, changeMode } = route.params || {};
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(false);
  const { state, dispatch } = useStore();
  const userId = auth?.userId || state.auth?.userId;
  useEffect(() => {
    if (confirm.length !== 4) return;
    if (confirm === pin) {
      (async () => {
        try {
          // Demo sign-ins have no server account.
          if (!String(userId).startsWith('demo-')) await saveServerPin(confirm);
          await savePin(confirm);
        } catch (e) {
          Alert.alert('Could not save your PIN', e.message || 'Please try again.', [{ text: 'OK', onPress: () => setConfirm('') }], { cancelable: false });
          return;
        }
        if (changeMode) {
          dispatch({ type: 'SET_PIN' });
          Alert.alert('PIN updated', 'Your new 4-digit PIN is saved.', [{ text: 'Done', onPress: () => nav.popToTop() }], { cancelable: false });
        } else {
          return finishSignIn({ dispatch, nav, profile, auth });
        }
        setConfirm('');
      })();
    } else {
      setError(true);
      hapticFailure();
      Alert.alert('PINs do not match', 'Both entries must be the same 4 digits.', [{ text: 'Try again', onPress: () => { setConfirm(''); setError(false); } }], { cancelable: false });
    }
  }, [confirm, pin, profile, auth, changeMode, userId, dispatch, nav]);
  return (
    <PinLayout showBack>
      <PinLogo />
      <PinEntry title="Confirm your PIN" hint="Re-enter the same 4 digits" value={confirm} setValue={setConfirm} error={error} />
    </PinLayout>
  );
}

export function Unlock() {
  const nav = useNavigation();
  const { dispatch } = useStore();
  const check = usePinCheck({ prompt: 'Unlock 2Rays', onPass: () => nav.reset({ index: 0, routes: [{ name: 'Main' }] }) });
  const { compact } = useResponsive();
  const { big } = useAppWindow();
  const logo = compact || big ? { width: 112, height: 125 } : { width: 176, height: 196 };
  const forgot = () => Alert.alert('Forgot PIN?', 'Log out and sign in again to create a new PIN.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: async () => { await deleteServerPin().catch(() => {}); dispatch({ type: 'LOGOUT' }); nav.reset({ index: 0, routes: [{ name: 'Welcome' }] }); } },
  ]);
  return (
    <PinLayout compact>
      <RemitLogo width={logo.width} height={logo.height} style={styles.unlockLogo} />
      <Text style={styles.unlockTitle}>Your secret code is required to unlock 2Rays Remit</Text>
      <PinDots filled={check.filled} error={check.error} />
      <Text style={styles.unlockHint} accessibilityLiveRegion="polite">{check.message}</Text>
      <Keypad {...check.keypad} />
      <Pressable style={styles.forgot} onPress={forgot} hitSlop={8} accessibilityRole="button" accessibilityLabel="Forgot PIN">
        <Text style={styles.forgotText}>Forgot PIN?</Text>
      </Pressable>
    </PinLayout>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 18, paddingTop: 26, paddingBottom: 12 },
  contentCompact: { paddingTop: 34 },
  menuHeader: { paddingHorizontal: 20 },
  contentBig: { justifyContent: 'center', paddingTop: 26 },
  back: { position: 'absolute', top: 6, left: 18, zIndex: 2, width: 48, height: 48, justifyContent: 'center' },
  backText: { fontFamily: fonts.regular, color: colors.inkDark, fontSize: 40, lineHeight: 50 },
  logo: { marginBottom: 22 },
  unlockLogo: { marginBottom: 18 },
  title: { fontFamily: fonts.regular, fontSize: 28, lineHeight: 35, color: colors.inkDark, textAlign: 'center', marginBottom: 30 },
  hint: { minHeight: 20, marginTop: 15, marginBottom: 0, fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, textAlign: 'center' },
  unlockTitle: { maxWidth: 350, fontFamily: fonts.regular, fontSize: 20, lineHeight: 27, color: colors.inkDark, textAlign: 'center', marginBottom: 26 },
  unlockHint: { minHeight: 20, fontFamily: fonts.regular, fontSize: 13, color: colors.brandRed, marginTop: 12 },
  forgot: { paddingVertical: 12, paddingHorizontal: 24 },
  forgotText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  errorText: { color: colors.brandRed },
});
