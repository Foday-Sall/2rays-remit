// OTP verification screen.
// mode 'sms'  — real Coinbase Embedded Wallets SMS OTP (verifySmsOTP).
// mode 'demo' — local demo code (246810) while no CDP Project ID exists.
// Both paths end on CreatePin (new users) or Main (returning users).
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVerifySmsOTP } from '@coinbase/cdp-hooks';
import OtpBoxes from '../components/OtpBoxes';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';
import { fmtNational } from '../lib/format';
import { CDP_ENABLED } from '../lib/cdp';
import { useStore } from '../store';
import { authFromUser } from '../lib/authUser';

const DEMO_CODE = '246810';

export default function Otp() {
  const route = useRoute();
  const mode = route.params?.mode || 'demo';
  return mode === 'sms' && CDP_ENABLED ? <SmsOtp /> : <DemoOtp />;
}

function SmsOtp() {
  const nav = useNavigation();
  const route = useRoute();
  const { dispatch, state } = useStore();
  const profile = route.params?.profile || { name: '', phone: '' };
  const flowId = route.params?.flowId;
  const { verifySmsOTP } = useVerifySmsOTP();
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const { width } = useWindowDimensions();

  const submit = useCallback(async () => {
    if (busy || code.length !== 6) return;
    setBusy(true);
    try {
      const { user } = await verifySmsOTP({ flowId, otp: code });
      dispatch({
        type: 'AUTH_USER',
        auth: authFromUser('sms', user, { phone: profile.phone, name: profile.name }),
      });
      nav.reset({ index: 0, routes: [state.pin ? { name: 'Main' } : { name: 'CreatePin', params: { profile } }] });
    } catch (e) {
      setError(true);
      setTimeout(() => {
        setCode('');
        setError(false);
        setBusy(false);
      }, 650);
    }
  }, [busy, code, flowId, verifySmsOTP, dispatch, nav, profile, state.pin]);

  useEffect(() => {
    if (code.length === 6) submit();
  }, [code, submit]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.scroll, { maxWidth: Math.min(width, 520) }]} keyboardShouldPersistTaps="handled" bounces={false}>
          <Text style={styles.title}>Verify your number</Text>
          <Text style={styles.sub}>
            Enter the 6-digit code Coinbase sent to{'\n'}
            <Text style={styles.phone}>{profile.phone ? `+1 ${fmtNational(profile.phone)}` : 'your number'}</Text>
          </Text>
          <OtpBoxes value={code} onChange={setCode} error={error} />
          {error ? <Text style={styles.err}>That code is not right. Try again.</Text> : null}
          <View style={styles.chip}>
            <Text style={styles.chipLabel}>Real SMS from Coinbase — no demo code needed.</Text>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label={busy ? 'Verifying…' : 'Verify'} onPress={submit} disabled={code.length !== 6 || busy} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function DemoOtp() {
  const nav = useNavigation();
  const route = useRoute();
  const profile = route.params?.profile || { name: '', phone: '' };
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const { width } = useWindowDimensions();

  const submit = (value) => {
    if (value === DEMO_CODE) {
      nav.navigate('CreatePin', { profile });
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
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.scroll, { maxWidth: Math.min(width, 520) }]} keyboardShouldPersistTaps="handled" bounces={false}>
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
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label="Verify" onPress={() => submit(code)} disabled={code.length !== 6} />
          <Text
            style={styles.resend}
            onPress={() => Alert.alert('Demo', 'In this demo the code is always ' + DEMO_CODE + '. Add a Coinbase CDP Project ID to send real SMS codes.')}
          >
            Resend code
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
