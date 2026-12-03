// Registration / sign-in hub: full name + USA phone number (+1 SMS OTP via
// Coinbase Embedded Wallets), Continue with Google (Coinbase OAuth) and
// Continue with Email (Coinbase Email OTP). When no CDP Project ID is
// configured the phone path falls back to the local demo code so the APK
// always works. Everything after sign-in stays in demo mode.
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, Alert, ActivityIndicator, Animated, Pressable, useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignInWithSms, useSignInWithOAuth, useCurrentUser } from '@coinbase/cdp-hooks';
import WIcon from '../components/Icon';
import PhoneField from '../components/PhoneField';
import PrimaryButton from '../components/PrimaryButton';
import GoogleIcon from '../components/GoogleIcon';
import { USFlag } from '../components/Flags';
import { colors, fonts } from '../theme';
import { CDP_ENABLED } from '../lib/cdp';
import { useStore } from '../store';
import { authFromUser } from '../lib/authUser';
import { SvgXml } from 'react-native-svg';

const MAIL_XML = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="#1434CB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 6h18v12H3z"/><path fill="none" stroke="#1434CB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="m3 7 9 6 9-6"/></svg>`;

function MailIcon({ size = 20 }) {
  return <SvgXml xml={MAIL_XML} width={size} height={size} />;
}

function friendlyError(e, fallback) {
  const msg = typeof e === 'string' ? e : e?.message || '';
  if (/cancel/i.test(msg)) return 'The sign-in window was closed before finishing.';
  if (/network|fetch/i.test(msg)) return 'Network problem — check your connection and try again.';
  return fallback;
}

export default function Register() {
  // Coinbase hooks need the CDPHooksProvider; split so demo mode never
  // mounts them.
  if (!CDP_ENABLED) return <RegisterScreen mode="demo" />;
  return <RegisterScreen mode="cdp" />;
}

function RegisterScreen({ mode }) {
  const nav = useNavigation();
  const { dispatch, state } = useStore();
  const [name, setName] = useState(state.profile?.name || '');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(null); // null | 'sms' | 'google'
  const { width } = useWindowDimensions();

  const valid = name.trim().length >= 3 && phone.replace(/\D/g, '').length === 10;

  // CDP hooks — only invoked when mode === 'cdp', but called unconditionally
  // here because this component only renders inside the provider tree for
  // cdp mode... except demo mode also renders it. Guard with no-op shims.
  const cdp = useCdpShims(mode);

  const afterAuth = (method, user, extra) => {
    dispatch({ type: 'AUTH_USER', auth: authFromUser(method, user, extra) });
    setBusy(null);
    nav.reset({ index: 0, routes: [state.pin ? { name: 'Main' } : { name: 'CreatePin', params: { profile: { name: name.trim() } } }] });
  };

  const continueSms = async () => {
    if (!valid) {
      Alert.alert('Check your details', 'Enter your full name and a 10-digit US mobile number.');
      return;
    }
    const profile = { name: name.trim(), phone: '+1' + phone.replace(/\D/g, '') };
    setBusy('sms');
    try {
      if (mode === 'cdp') {
        const result = await cdp.signInWithSms({ phoneNumber: profile.phone });
        setBusy(null);
        nav.navigate('Otp', { mode: 'sms', flowId: result.flowId, profile });
      } else {
        setBusy(null);
        nav.navigate('Otp', { mode: 'demo', profile });
      }
    } catch (e) {
      setBusy(null);
      Alert.alert('Could not send code', friendlyError(e, 'Coinbase could not send an SMS to that number.'));
    }
  };

  const continueGoogle = async () => {
    if (name.trim().length < 3) {
      Alert.alert('One more thing', 'Enter your full name first — we use it on your transfers.');
      return;
    }
    if (mode !== 'cdp') {
      Alert.alert(
        'Google sign-in not configured',
        'Add your Coinbase CDP Project ID (EXPO_PUBLIC_CDP_PROJECT_ID in .env, or the EXPO_PUBLIC_CDP_PROJECT_ID GitHub Actions secret) and rebuild to enable real Google sign-in.',
      );
      return;
    }
    setBusy('google');
    try {
      await cdp.signInWithOAuth('google');
      // The promise resolves after the OAuth redirect lands back in the
      // app; completion (dispatch + navigation) happens in watchGoogle.
    } catch (e) {
      setBusy(null);
      Alert.alert('Google sign-in failed', friendlyError(e, 'The Google sign-in was cancelled or failed.'));
    }
  };

  const goEmail = () => {
    if (name.trim().length < 3) {
      Alert.alert('One more thing', 'Enter your full name first — we use it on your transfers.');
      return;
    }
    nav.navigate('EmailEntry', { profile: { name: name.trim() } });
  };

  // Google OAuth completes asynchronously via the native callback — watch
  // currentUser flip to non-null while a google sign-in is in flight.
  useEffect(() => {
    if (mode !== 'cdp' || busy !== 'google' || !cdp.currentUser) return;
    afterAuth('google', cdp.currentUser, { name: name.trim() });
  }, [busy, cdp.currentUser]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { maxWidth: Math.min(width, 520) }]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <Pressable
            style={styles.back}
            onPress={() => nav.goBack()}
            hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <WIcon name="back" size={24} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.sub}>
            2Rays sends money to The Gambia. Verify your US number, or continue with Google or email.
          </Text>

          <Text style={styles.label}>Full name</Text>
          <View style={styles.field}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Lamin Touray"
              placeholderTextColor={colors.grayBlue}
              value={name}
              onChangeText={setName}
              textContentType="name"
              returnKeyType="next"
              accessibilityLabel="Full name"
            />
          </View>

          <Text style={styles.label}>Mobile number</Text>
          <PhoneField mode="boxed" value={phone} onChange={setPhone} />

          <View style={styles.usaRow}>
            <USFlag size={18} />
            <Text style={styles.usaText}>USA numbers only — +1 SMS verification</Text>
          </View>

          <View style={styles.ctaWrap}>
            <PrimaryButton
              label={busy === 'sms' ? 'Sending code…' : 'Continue'}
              onPress={continueSms}
              disabled={!valid || busy != null}
            />
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <AuthButton
            onPress={continueGoogle}
            disabled={busy != null}
            busy={busy === 'google'}
            icon={<GoogleIcon size={20} />}
            label="Continue with Google"
          />
          <AuthButton
            onPress={goEmail}
            disabled={busy != null}
            icon={<MailIcon size={20} />}
            label="Continue with Email"
            outline
          />
          <View style={{ height: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Stable, unconditional call sites for the CDP hooks. In demo mode the
// hooks still run (no-op inside — they return functions we never call),
// which keeps React hook order identical between modes.
let cdpHooksWarned = false;
function useCdpShims(mode) {
  let signInWithSms = async () => { throw new Error('CDP not configured'); };
  let signInWithOAuth = async () => { throw new Error('CDP not configured'); };
  let currentUser = null;
  try {
    const sms = useSignInWithSms();
    const oauth = useSignInWithOAuth();
    const me = useCurrentUser();
    if (mode === 'cdp') {
      signInWithSms = sms.signInWithSms;
      signInWithOAuth = oauth.signInWithOAuth;
      currentUser = me.currentUser;
    }
  } catch (e) {
    // Provider missing (demo mode) — shims already in place.
    if (!cdpHooksWarned && mode === 'cdp') {
      cdpHooksWarned = true;
      console.warn('[cdp] hooks unavailable without provider:', e?.message);
    }
  }
  return { signInWithSms, signInWithOAuth, currentUser };
}

function AuthButton({ onPress, icon, label, busy, disabled, outline }) {
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = () => Animated.spring(scale, { toValue: 0.97, speed: 30, bounciness: 5, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, speed: 22, bounciness: 6, useNativeDriver: true }).start();
  return (
    <Pressable
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.authBtn, outline ? styles.authBtnOutline : null, pressed && { opacity: 0.8 }, disabled && { opacity: 0.75 }]}
    >
      <Animated.View style={[styles.authBtnInner, { transform: [{ scale }] }]}>
        {busy ? <ActivityIndicator size="small" color={colors.blue} /> : icon}
        <Text style={[styles.authBtnText, outline ? { color: colors.blue } : null]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, alignSelf: 'center', width: '100%' },
  back: { alignSelf: 'flex-start', marginBottom: 10, padding: 4 },
  title: { fontFamily: fonts.black, fontSize: 26, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14.5, color: colors.grayBlue, lineHeight: 21, marginTop: 8, marginBottom: 22 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginBottom: 8 },
  field: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE4F2', borderRadius: 14,
    height: 56, justifyContent: 'center', paddingHorizontal: 14, marginBottom: 20,
  },
  input: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  usaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  usaText: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginLeft: 10 },
  ctaWrap: { marginTop: 22 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E4EAF3' },
  dividerText: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.grayBlue, marginHorizontal: 12 },
  authBtn: {
    borderWidth: 1.4, borderColor: '#DCE4F2', borderRadius: 16, backgroundColor: '#FFFFFF',
    minHeight: 56, justifyContent: 'center', marginBottom: 12,
  },
  authBtnOutline: { borderColor: colors.blue },
  authBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 8 },
  authBtnText: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.ink },
});
