// Registration / sign-in hub (demo mode).
// Full name + US mobile number -> SMS verification screen (the 6-digit demo
// code is shown there). "Continue with Google" opens a mock Google account
// picker, and "Continue with Email" leads to the email demo code screen.
// Everything after sign-in (balance, top up, sending) runs on local demo
// data — no backend calls, no third-party auth SDKs.
import React, { useRef, useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, Alert, ActivityIndicator, Animated, Pressable, useWindowDimensions,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import WIcon from '../components/Icon';
import PhoneField from '../components/PhoneField';
import PrimaryButton from '../components/PrimaryButton';
import GoogleIcon from '../components/GoogleIcon';
import { USFlag } from '../components/Flags';
import { colors, fonts } from '../theme';
import { useStore } from '../store';
import { authFromUser } from '../lib/authUser';
import { SvgXml } from 'react-native-svg';

const MAIL_XML = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="#1434CB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 6h18v12H3z"/><path fill="none" stroke="#1434CB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="m3 7 9 6 9-6"/></svg>`;

function MailIcon({ size = 20 }) {
  return <SvgXml xml={MAIL_XML} width={size} height={size} />;
}

// Derive a friendly demo Gmail address from the entered name.
function slugEmail(name) {
  const clean = (name || 'demo user').toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/);
  const parts = clean.slice(0, 2).join('.');
  return (parts || 'demo.user') + '@gmail.com';
}

// Mock Google account picker — looks like the real "Choose an account"
// sheet so the demo flow feels authentic, but nothing leaves the device.
function GoogleSheet({ visible, onClose, name, onPick }) {
  const [busy, setBusy] = useState(false);
  const primary = { name: name.trim(), email: slugEmail(name) };
  const guest = { name: 'Demo User', email: 'demo.user@gmail.com' };

  const pick = (account) => {
    if (busy) return;
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      onPick(account);
    }, 550);
  };

  const Avatar = ({ initial, color }) => (
    <View style={[gs.avatar, { backgroundColor: color }]}>
      <Text style={gs.avatarText}>{initial}</Text>
    </View>
  );

  const AccountRow = ({ account, color, index }) => (
    <Pressable
      style={({ pressed }) => [gs.account, pressed && { opacity: 0.6 }]}
      onPress={() => pick(account)}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={`Continue as ${account.name}`}
    >
      {busy ? (
        <View style={gs.avatar}><ActivityIndicator size="small" color={colors.grayBlue} /></View>
      ) : (
        <Avatar initial={account.name.charAt(0).toUpperCase()} color={color} />
      )}
      <View style={gs.accountCopy}>
        <Text style={gs.accountName}>{account.name}</Text>
        <Text style={gs.accountEmail}>{account.email}</Text>
      </View>
      {index === 0 && !busy ? <Text style={gs.signedOut}>Signed out</Text> : null}
    </Pressable>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={gs.backdrop} onPress={onClose}>
        <Pressable style={gs.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={gs.handle} />
          <View style={gs.head}>
            <GoogleIcon size={34} />
            <Text style={gs.headTitle}>Choose an account</Text>
            <Text style={gs.headSub}>to continue to 2Rays Remit</Text>
          </View>
          <AccountRow account={primary} color="#4F40E2" index={0} />
          <View style={gs.hairline} />
          <AccountRow account={guest} color="#1A9E5C" index={1} />
          <Text style={gs.note}>Demo sign-in — no real Google account is used.</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function Register() {
  const nav = useNavigation();
  const { dispatch, state } = useStore();
  const [name, setName] = useState(state.profile?.name || '');
  const [phone, setPhone] = useState('');
  const [googleOpen, setGoogleOpen] = useState(false);
  const { width } = useWindowDimensions();

  const valid = name.trim().length >= 3 && phone.replace(/\D/g, '').length === 10;

  // Land new users on CreatePin (carrying profile + auth so the PIN screen
  // can complete registration); returning users with a PIN go straight in.
  const finishAuth = (auth) => {
    if (state.pinSet || state.pin) {
      dispatch({ type: 'AUTH_USER', auth });
      nav.reset({ index: 0, routes: [{ name: 'Main' }] });
    } else {
      nav.navigate('CreatePin', { profile: { name: auth.name || name.trim() }, auth });
    }
  };

  const continueSms = () => {
    if (!valid) {
      Alert.alert('Check your details', 'Enter your full name and a 10-digit US mobile number.');
      return;
    }
    const profile = { name: name.trim(), phone: '+1' + phone.replace(/\D/g, '') };
    nav.navigate('Otp', { profile });
  };

  const continueGoogle = () => {
    if (name.trim().length < 3) {
      Alert.alert('One more thing', 'Enter your full name first — we use it on your transfers.');
      return;
    }
    setGoogleOpen(true);
  };

  const googlePicked = (account) => {
    setGoogleOpen(false);
    finishAuth(authFromUser('google', null, { name: account.name, email: account.email }));
  };

  const goEmail = () => {
    if (name.trim().length < 3) {
      Alert.alert('One more thing', 'Enter your full name first — we use it on your transfers.');
      return;
    }
    nav.navigate('EmailEntry', { profile: { name: name.trim() } });
  };

  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FadeIn style={{ flex: 1 }}><ScrollView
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
            <PrimaryButton label="Continue" onPress={continueSms} disabled={!valid} />
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <AuthButton
            onPress={continueGoogle}
            icon={<GoogleIcon size={20} />}
            label="Continue with Google"
          />
          <AuthButton
            onPress={goEmail}
            icon={<MailIcon size={20} />}
            label="Continue with Email"
            outline
          />
          <View style={{ height: 24 }} />
        </ScrollView></FadeIn>
      </KeyboardAvoidingView>

      <GoogleSheet
        visible={googleOpen}
        onClose={() => setGoogleOpen(false)}
        name={name}
        onPick={googlePicked}
      />
    </Page>
  );
}

function AuthButton({ onPress, icon, label, outline }) {
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = () => Animated.spring(scale, { toValue: 0.97, speed: 30, bounciness: 5, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, speed: 22, bounciness: 6, useNativeDriver: true }).start();
  return (
    <Pressable
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.authBtn, outline ? styles.authBtnOutline : null, pressed && { opacity: 0.8 }]}
    >
      <Animated.View style={[styles.authBtnInner, { transform: [{ scale }] }]}>
        {icon}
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

const gs = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(12, 26, 64, 0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 24, paddingBottom: 34, paddingTop: 10,
  },
  handle: { width: 42, height: 5, borderRadius: 3, backgroundColor: '#DDE3EE', alignSelf: 'center', marginBottom: 18 },
  head: { alignItems: 'center', marginBottom: 12 },
  headTitle: { fontFamily: fonts.black, fontSize: 21, color: '#202124', marginTop: 10 },
  headSub: { fontFamily: fonts.regular, fontSize: 13.5, color: '#5F6368', marginTop: 4 },
  account: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.black, fontSize: 19, color: '#FFFFFF' },
  accountCopy: { flex: 1, marginLeft: 14 },
  accountName: { fontFamily: fonts.bold, fontSize: 15.5, color: '#202124' },
  accountEmail: { fontFamily: fonts.regular, fontSize: 13, color: '#5F6368', marginTop: 2 },
  signedOut: { fontFamily: fonts.regular, fontSize: 11.5, color: '#9AA0A6' },
  hairline: { height: 1, backgroundColor: '#E8EAED' },
  note: {
    fontFamily: fonts.regular, fontSize: 12, color: colors.grayBlue,
    textAlign: 'center', marginTop: 18,
  },
});
