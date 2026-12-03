// Email OTP — completes the Coinbase Email OTP flow (verifyEmailOTP) and
// lands the user on CreatePin (new) or Main (returning).
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVerifyEmailOTP } from '@coinbase/cdp-hooks';
import OtpBoxes from '../components/OtpBoxes';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';
import { useStore } from '../store';
import { authFromUser } from '../lib/authUser';

export default function EmailOtp() {
  const nav = useNavigation();
  const route = useRoute();
  const { dispatch, state } = useStore();
  const { flowId, email, profile } = route.params || {};
  const { verifyEmailOTP } = useVerifyEmailOTP();
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const { width } = useWindowDimensions();

  const submit = useCallback(async () => {
    if (busy || code.length !== 6) return;
    setBusy(true);
    try {
      const { user } = await verifyEmailOTP({ flowId, otp: code });
      dispatch({
        type: 'AUTH_USER',
        auth: authFromUser('email', user, { email, name: profile?.name }),
      });
      nav.reset({ index: 0, routes: [state.pin ? { name: 'Main' } : { name: 'CreatePin', params: { profile: profile || { name: '' } } }] });
    } catch (e) {
      setError(true);
      setTimeout(() => {
        setCode('');
        setError(false);
        setBusy(false);
      }, 650);
    }
  }, [busy, code, flowId, verifyEmailOTP, dispatch, nav, email, profile, state.pin]);

  useEffect(() => {
    if (code.length === 6) submit();
  }, [code, submit]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.scroll, { maxWidth: Math.min(width, 520) }]} keyboardShouldPersistTaps="handled" bounces={false}>
          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.sub}>
            Enter the 6-digit code Coinbase sent to{'\n'}
            <Text style={styles.phone}>{email || 'your email'}</Text>
          </Text>
          <OtpBoxes value={code} onChange={setCode} error={error} />
          {error ? <Text style={styles.err}>That code is not right. Try again.</Text> : null}
          <View style={styles.chip}>
            <Text style={styles.chipLabel}>Real code from Coinbase — check spam if you don't see it.</Text>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label={busy ? 'Verifying…' : 'Verify'} onPress={submit} disabled={code.length !== 6 || busy} />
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
  footer: { padding: 24 },
});
