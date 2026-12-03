// PIN screens: create / confirm / unlock — one component, exact recreation
// of the 2Rays PIN reference (logo, dots, borderless keypad, FORGOT? aux).
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RemitLogo from '../components/RemitLogo';
import Keypad from '../components/Keypad';
import PinDots from '../components/PinDots';
import { useStore } from '../store';
import { colors, fonts } from '../theme';

// ---- Create / Confirm ----
export function CreatePin() {
  const nav = useNavigation();
  const route = useRoute();
  const { height, width } = useWindowDimensions();
  const compact = height < 700 || width > height;
  const tight = height < 490 || width > height;
  const profile = route.params?.profile || null; // null = "change PIN" mode
  const [pin, setPin] = useState('');
  const { state, dispatch } = useStore();

  useEffect(() => {
    if (pin.length === 4) {
      if (profile) {
        nav.navigate('ConfirmPin', { profile, pin });
      } else {
        nav.navigate('ConfirmPin', { pin, changeMode: true });
      }
      setPin('');
    }
  }, [pin]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: height < 640 ? 8 : compact ? 18 : 42, paddingBottom: 12 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Pressable style={s.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={s.backText}>Back</Text>
        </Pressable>
        <RemitLogo width={tight ? 58 : compact ? 72 : 90} height={tight ? 64 : compact ? 80 : 100} style={[s.logo, { marginBottom: tight ? 4 : compact ? 10 : 18 }]} />
        <Text style={[s.title, compact ? s.titleCompact : null, tight ? s.titleTight : null]}>Create your 4-digit PIN</Text>
        <PinDots filled={pin.length} />
        <Text style={[s.hint, compact ? s.hintCompact : null]}>Used to unlock 2Rays and confirm transfers</Text>
        <View style={[s.pad, { marginTop: tight ? 0 : compact ? 4 : 10 }]}>
          <Keypad
            onDigit={(d) => setPin((p) => (p + d).slice(0, 4))}
            onBackspace={() => setPin((p) => p.slice(0, -1))}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function ConfirmPin() {
  const nav = useNavigation();
  const route = useRoute();
  const { height, width } = useWindowDimensions();
  const compact = height < 700 || width > height;
  const tight = height < 490 || width > height;
  const { profile, pin, changeMode } = route.params || {};
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(false);
  const { dispatch } = useStore();

  useEffect(() => {
    if (confirm.length === 4) {
      if (confirm === pin) {
        if (changeMode) {
          dispatch({ type: 'SET_PIN', pin: confirm });
          Alert.alert('PIN updated', 'Your new 4-digit PIN is saved.', [
            { text: 'Done', onPress: () => nav.popToTop() },
          ]);
          setConfirm('');
        } else {
          dispatch({ type: 'REGISTER', profile, pin: confirm });
          nav.reset({ index: 0, routes: [{ name: 'Main' }] });
        }
      } else {
        setError(true);
        Alert.alert('PINs do not match', 'Both entries must be the same 4 digits.', [
          { text: 'Try again', onPress: () => { setConfirm(''); setError(false); } },
        ]);
      }
    }
  }, [confirm]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: height < 640 ? 8 : compact ? 18 : 42, paddingBottom: 12 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Pressable style={s.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={s.backText}>Back</Text>
        </Pressable>
        <RemitLogo width={tight ? 58 : compact ? 72 : 90} height={tight ? 64 : compact ? 80 : 100} style={[s.logo, { marginBottom: tight ? 4 : compact ? 10 : 18 }]} />
        <Text style={[s.title, compact ? s.titleCompact : null, tight ? s.titleTight : null]}>Confirm your PIN</Text>
        <PinDots filled={confirm.length} error={error} />
        <Text style={[s.hint, compact ? s.hintCompact : null]}>Re-enter the same 4 digits</Text>
        <View style={[s.pad, { marginTop: tight ? 0 : compact ? 4 : 10 }]}>
          <Keypad
            onDigit={(d) => setConfirm((p) => (p + d).slice(0, 4))}
            onBackspace={() => setConfirm((p) => p.slice(0, -1))}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- Unlock (login) — exact reference recreation ----
export function Unlock() {
  const nav = useNavigation();
  const { height, width } = useWindowDimensions();
  const compact = height < 700 || width > height;
  const tight = height < 490 || width > height;
  const { state, dispatch } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const forgot = () => {
    Alert.alert('Forgot PIN?', 'This demo stores your PIN on the device only. To reset it, log out and register again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'LOGOUT' });
          nav.reset({ index: 0, routes: [{ name: 'Welcome' }] });
        },
      },
    ]);
  };

  useEffect(() => {
    if (pin.length === 4) {
      if (pin === state.pin) {
        nav.reset({ index: 0, routes: [{ name: 'Main' }] });
        setPin('');
      } else {
        setError(true);
        setTimeout(() => {
          setPin('');
          setError(false);
        }, 700);
      }
    }
  }, [pin, state.pin]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: height < 640 ? 10 : compact ? 22 : 52, paddingBottom: 12 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <RemitLogo width={tight ? 62 : compact ? 78 : 96} height={tight ? 69 : compact ? 87 : 107} style={[s.logoUnlock, { marginBottom: tight ? 8 : compact ? 14 : 22 }]} />
        <Text style={[s.unlockTitle, compact ? s.unlockCompact : null, tight ? s.unlockTight : null]}>Your secret code is required to unlock 2Rays</Text>
        <PinDots filled={pin.length} error={error} />
        {error ? <Text style={[s.err, compact ? s.hintCompact : null]}>Wrong PIN — try again</Text> : <Text style={[s.hint, compact ? s.hintCompact : null]}> </Text>}
        <View style={[s.pad, { marginTop: tight ? 0 : compact ? 4 : 10 }]}>
          <Keypad
            onDigit={(d) => setPin((p) => (p + d).slice(0, 4))}
            onBackspace={() => setPin((p) => p.slice(0, -1))}
            leftAux="FORGOT?"
            leftAuxPress={forgot}
            leftAuxLabel="Forgot PIN"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 12 },
  back: { position: 'absolute', top: 2, left: 14, minWidth: 48, minHeight: 48, justifyContent: 'center', paddingLeft: 8, zIndex: 1 },
  backText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  logo: { marginBottom: 18 },
  logoUnlock: { marginBottom: 22 },
  title: { fontFamily: fonts.regular, fontSize: 29, color: '#1F1F1F', marginBottom: 30, textAlign: 'center' },
  titleCompact: { fontSize: 25, marginBottom: 17 },
  titleTight: { fontSize: 21, marginBottom: 10 },
  unlockTitle: { fontFamily: fonts.regular, fontSize: 20, lineHeight: 27, textAlign: 'center', color: '#1F1F1F', marginHorizontal: 22, marginBottom: 28 },
  unlockCompact: { fontSize: 18, lineHeight: 23, marginHorizontal: 16, marginBottom: 14 },
  unlockTight: { fontSize: 16, lineHeight: 20, marginBottom: 8 },
  hint: { fontFamily: fonts.regular, fontSize: 13.5, color: colors.grayBlue, marginTop: 14, marginBottom: 22, minHeight: 18, textAlign: 'center' },
  hintCompact: { marginTop: 7, marginBottom: 10 },
  err: { fontFamily: fonts.bold, fontSize: 13, color: colors.brandRed, marginTop: 14, marginBottom: 22, minHeight: 18, textAlign: 'center' },
  pad: { alignSelf: 'stretch' },
});
