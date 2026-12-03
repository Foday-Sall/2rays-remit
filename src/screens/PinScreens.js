// PIN screens: create / confirm / unlock — one component, exact recreation
// of the 2Rays PIN reference (logo, dots, borderless keypad, FORGOT? aux).
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, Keyboard } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import RemitLogo from '../components/RemitLogo';
import Keypad from '../components/Keypad';
import PinDots from '../components/PinDots';
import { useStore } from '../store';
import { colors, fonts } from '../theme';

// ---- Create / Confirm ----
export function CreatePin() {
  const nav = useNavigation();
  const route = useRoute();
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
    <View style={s.wrap}>
      <Text style={s.back} onPress={() => nav.goBack()}>Back</Text>
      <RemitLogo width={90} height={100} style={s.logo} />
      <Text style={s.title}>Create your 4-digit PIN</Text>
      <PinDots filled={pin.length} />
      <Text style={s.hint}>Used to unlock 2Rays and confirm transfers</Text>
      <View style={s.pad}>
        <Keypad
          onDigit={(d) => setPin((p) => (p + d).slice(0, 4))}
          onBackspace={() => setPin((p) => p.slice(0, -1))}
        />
      </View>
    </View>
  );
}

export function ConfirmPin() {
  const nav = useNavigation();
  const route = useRoute();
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
    <View style={s.wrap}>
      <Text style={s.back} onPress={() => nav.goBack()}>Back</Text>
      <RemitLogo width={90} height={100} style={s.logo} />
      <Text style={s.title}>Confirm your PIN</Text>
      <PinDots filled={confirm.length} error={error} />
      <Text style={s.hint}>Re-enter the same 4 digits</Text>
      <View style={s.pad}>
        <Keypad
          onDigit={(d) => setConfirm((p) => (p + d).slice(0, 4))}
          onBackspace={() => setConfirm((p) => p.slice(0, -1))}
        />
      </View>
    </View>
  );
}

// ---- Unlock (login) — exact reference recreation ----
export function Unlock() {
  const nav = useNavigation();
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
    <View style={s.wrap}>
      <RemitLogo width={96} height={107} style={s.logoUnlock} />
      <Text style={s.unlockTitle}>Your secret code is required to unlock 2Rays</Text>
      <PinDots filled={pin.length} error={error} />
      {error ? <Text style={s.err}>Wrong PIN — try again</Text> : <Text style={s.hint}> </Text>}
      <View style={s.pad}>
        <Keypad
          onDigit={(d) => setPin((p) => (p + d).slice(0, 4))}
          onBackspace={() => setPin((p) => p.slice(0, -1))}
          leftAux="FORGOT?"
          leftAuxPress={forgot}
          leftAuxLabel="Forgot PIN"
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 64 },
  back: { position: 'absolute', top: 18, left: 24, fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  logo: { marginBottom: 20 },
  logoUnlock: { marginBottom: 24 },
  title: { fontFamily: fonts.regular, fontSize: 29, color: '#1F1F1F', marginBottom: 34 },
  unlockTitle: { fontFamily: fonts.regular, fontSize: 20, lineHeight: 27, textAlign: 'center', color: '#1F1F1F', marginHorizontal: 22, marginBottom: 34 },
  hint: { fontFamily: fonts.regular, fontSize: 13.5, color: colors.grayBlue, marginTop: 18, marginBottom: 26, height: 18 },
  err: { fontFamily: fonts.bold, fontSize: 13, color: colors.brandRed, marginTop: 18, marginBottom: 26, height: 18 },
  pad: { alignSelf: 'stretch' },
});
