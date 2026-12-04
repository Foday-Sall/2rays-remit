// SMS OTP verification (demo mode).
// The 6-digit code is local: 246810, shown in the hint chip so anyone can
// complete the flow without a backend. Success carries the profile + auth
// record into CreatePin (new users) or straight to Main (returning users).
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import OtpBoxes from '../components/OtpBoxes';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';
import { fmtNational } from '../lib/format';
import { useStore } from '../store';
import { authFromUser } from '../lib/authUser';

const DEMO_CODE = '246810';

export default function Otp() {
  const nav = useNavigation();
  const route = useRoute();
  const { dispatch, state } = useStore();
  const profile = route.params?.profile || { name: '', phone: '' };
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const { width } = useWindowDimensions();

  const submit = (value) => {
    if (value === DEMO_CODE) {
      const auth = authFromUser('sms', null, { phone: profile.phone, name: profile.name });
      if (state.pinSet || state.pin) {
        dispatch({ type: 'AUTH_USER', auth });
        nav.reset({ index: 0, routes: [{ name: 'Main' }] });
      } else {
        nav.navigate('CreatePin', { profile, auth });
      }
    } else {
      setError(true);
      setTimeout(() => {
        setCode('');
        setError(false);
      }, 650);
    }
  };

  useEffect(() => {
    if (code.length === 6) submit(code);
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={[styles.scroll, { maxWidth: Math.min(width, 520) }]} keyboardShouldPersistTaps="handled" bounces={false}>
          <Text style={styles.title}>Verify your number</Text>
          <Text style={styles.sub}>
            Enter the 6-digit code we sent to{'\n'}
            <Text style={styles.phone}>+1 {fmtNational(profile.phone)}</Text>
          </Text>
          <OtpBoxes value={code} onChange={setCode} error={error} />
          {error ? <Text style={styles.err}>That code is not right. Try again.</Text> : null}
          <View style={styles.chip}>
            <Text style={styles.chipLabel}>Demo app — your code is</Text>
            <Text style={styles.chipCode}>{DEMO_CODE}</Text>
          </View>
        </ScrollView></FadeIn>
        <View style={styles.footer}>
          <PrimaryButton label="Verify" onPress={() => submit(code)} disabled={code.length !== 6} />
          <Text
            style={styles.resend}
            onPress={() => Alert.alert('Demo', 'In this demo the code is always ' + DEMO_CODE + '.')}
          >
            Resend code
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 42, alignSelf: 'center', width: '100%' },
  title: { fontFamily: fonts.black, fontSize: 26, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14.5, color: colors.grayBlue, lineHeight: 21, marginTop: 8 },
  phone: { fontFamily: fonts.bold, color: colors.ink },
  err: { fontFamily: fonts.bold, fontSize: 13, color: colors.brandRed, marginTop: 12 },
  chip: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', flexShrink: 1,
    backgroundColor: '#EEF4FF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginTop: 24,
  },
  chipLabel: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.grayBlue, flexShrink: 1 },
  chipCode: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.blue, marginLeft: 6, letterSpacing: 1 },
  footer: { padding: 24 },
  resend: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.blue, textAlign: 'center', marginTop: 16 },
});
