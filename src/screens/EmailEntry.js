// Email entry — starts the Coinbase Email OTP flow (real email code when a
// CDP Project ID is configured). Demo fallback explains how to enable it.
import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, Alert, useWindowDimensions, Pressable,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignInWithEmail } from '@coinbase/cdp-hooks';
import WIcon from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';
import { CDP_ENABLED } from '../lib/cdp';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmailEntry() {
  if (!CDP_ENABLED) return <EmailEntryScreen mode="demo" />;
  return <EmailEntryScreen mode="cdp" />;
}

function EmailEntryScreen({ mode }) {
  const nav = useNavigation();
  const route = useRoute();
  const profile = route.params?.profile || { name: '' };
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const { width } = useWindowDimensions();
  const cdp = useEmailShims(mode);

  const valid = EMAIL_RE.test(email.trim());

  const next = async () => {
    if (!valid) {
      Alert.alert('Check your email', 'Enter a valid email address.');
      return;
    }
    if (mode !== 'cdp') {
      Alert.alert(
        'Email sign-in not configured',
        'Add your Coinbase CDP Project ID (EXPO_PUBLIC_CDP_PROJECT_ID in .env, or the EXPO_PUBLIC_CDP_PROJECT_ID GitHub Actions secret) and rebuild to enable real email codes.',
      );
      return;
    }
    setBusy(true);
    try {
      const result = await cdp.signInWithEmail({ email: email.trim() });
      setBusy(false);
      nav.navigate('EmailOtp', { flowId: result.flowId, email: email.trim(), profile });
    } catch (e) {
      setBusy(false);
      const msg = typeof e === 'string' ? e : e?.message || '';
      Alert.alert('Could not send code', /network|fetch/i.test(msg) ? 'Network problem — check your connection and try again.' : 'Coinbase could not send a code to that email address.');
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { maxWidth: Math.min(width, 520) }]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <Pressable style={styles.back} onPress={() => nav.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
            <WIcon name="back" size={24} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Continue with email</Text>
          <Text style={styles.sub}>We email you a 6-digit code — no password to remember.</Text>

          <Text style={styles.label}>Email address</Text>
          <View style={styles.field}>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.grayBlue}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="done"
              accessibilityLabel="Email address"
            />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label={busy ? 'Sending code…' : 'Continue'} onPress={next} disabled={!valid || busy} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

let emailShimsWarned = false;
function useEmailShims(mode) {
  let signInWithEmail = async () => { throw new Error('CDP not configured'); };
  try {
    const hook = useSignInWithEmail();
    if (mode === 'cdp') signInWithEmail = hook.signInWithEmail;
  } catch (e) {
    if (!emailShimsWarned && mode === 'cdp') {
      emailShimsWarned = true;
      console.warn('[cdp] useSignInWithEmail unavailable:', e?.message);
    }
  }
  return { signInWithEmail };
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, alignSelf: 'center', width: '100%' },
  back: { alignSelf: 'flex-start', marginBottom: 10, padding: 4 },
  title: { fontFamily: fonts.black, fontSize: 26, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14.5, color: colors.grayBlue, lineHeight: 21, marginTop: 8, marginBottom: 26 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginBottom: 8 },
  field: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE4F2', borderRadius: 14,
    height: 56, justifyContent: 'center', paddingHorizontal: 14,
  },
  input: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  footer: { padding: 24 },
});
