// One sign-in for new and returning people: Apple or Google, legal details once, then the 4-digit PIN.
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { FadeIn, PressScale, useResponsive } from '../../components/ui/Motion';
import Fit from '../../components/ui/Fit';
import WIcon from '../../components/ui/Icon';
import { AppleIcon } from '../../components/brand/ApplePayMark';
import GoogleIcon from '../../components/brand/GoogleIcon';
import BrandScene, { useScene } from '../../components/brand/BrandScene';
import TransferIllustration from '../../components/brand/TransferIllustration';
import { colors, fonts } from '../../theme';
import { useStore } from '../../store';
import { authFromUser } from '../../services/authUser';
import { signInWithGoogle, signInWithApple, googleIsLive, resumeSignIn } from '../../services/socialSignIn';
import { savedProfileName } from '../../services/legalProfile';
import { hasServerPin } from '../../services/serverPin';
import { API_URL } from '../../services/config';

export default function Register() {
  const nav = useNavigation();
  const { dispatch, state } = useStore();
  const [busy, setBusy] = useState(null);
  const { width, ui } = useResponsive();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { openSheet, logoTop, unit } = useScene();
  
  const artWidth = Math.min(width - 48, 360);
  const type = (n) => ({ fontSize: n * ui });
  const round = { height: 58 * ui, borderRadius: 29 * ui };

  const finish = async (result) => {
    const name = result.name || state.profile?.name || '';
    const auth = authFromUser(result.method, null, { name, email: result.email });
    if (result.userId) auth.userId = result.userId;
    if (state.pinSet || state.pin) {
      dispatch({ type: 'AUTH_USER', auth });
      nav.reset({ index: 0, routes: [{ name: 'Main' }] });
      return;
    }
    // Someone who already gave their details on another phone is not asked again.
    let savedName = null;
    let hasPin = false;
    try {
      if (!result.demo) savedName = await savedProfileName();
      if (savedName) hasPin = await hasServerPin();
    } catch (e) {
      return Alert.alert('Sign-in failed', e.message);
    }
    if (savedName) {
      return nav.navigate(hasPin ? 'EnterPin' : 'CreatePin', { profile: { name: savedName }, auth });
    }
    nav.navigate('LegalDetails', { name, auth, demo: !!result.demo });
  };

  const run = async (method, signIn) => {
    if (busy) return;
    setBusy(method);
    const result = await signIn();
    if (result.ok) await finish(result);
    else if (!result.canceled) Alert.alert('Sign-in failed', result.message);
    setBusy(null);
  };

  useEffect(() => {
    if (state.hydrated) run('google', async () => (await resumeSignIn()) || { ok: false, canceled: true });
    // once, after the saved state is back
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.hydrated]);

  const apple = () => run('apple', signInWithApple);
  const isDemo = !googleIsLive || !API_URL;

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style="light" /> : null}
      <BrandScene from="compact" to="open" play={focused} />
      <View style={{ height: openSheet }}>
        <View style={[styles.column, { top: logoTop }]}>
          <FadeIn delay={250} style={styles.back}>
            <Pressable onPress={() => (nav.canGoBack() ? nav.goBack() : nav.replace('Welcome'))} hitSlop={14} accessibilityRole="button" accessibilityLabel="Back">
              <WIcon name="back" size={24} color={colors.white} />
            </Pressable>
          </FadeIn>
        </View>
        <View style={[styles.heading, { bottom: 40 * unit }]}>
          <FadeIn delay={300}><Text style={[styles.title, type(30)]}>Sign in to 2Rays</Text></FadeIn>
          <FadeIn delay={400}><Text style={[styles.sub, type(15), { lineHeight: 22 * ui }]}>New or returning, it is the same one tap.</Text></FadeIn>
        </View>
      </View>
      <View style={[styles.column, styles.wrap, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Fit width={artWidth}>
          <TransferIllustration s={(v) => v * (artWidth / 536)} />
        </Fit>
        <FadeIn delay={450} style={styles.buttons}>
          {Platform.OS === 'ios' ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={29 * ui}
              style={{ height: 58 * ui }}
              onPress={apple}
            />
          ) : (
            <PressScale onPress={apple} accessibilityLabel="Continue with Apple" style={[styles.btn, round, styles.appleBtn]}>
              {busy === 'apple' ? <ActivityIndicator color={colors.white} /> : (
                <View style={styles.row}><AppleIcon size={20 * ui} /><Text style={[styles.appleText, type(17)]}>Continue with Apple</Text></View>
              )}
            </PressScale>
          )}
          <PressScale onPress={() => run('google', signInWithGoogle)} accessibilityLabel="Continue with Google" style={[styles.btn, round, styles.googleBtn]}>
            {busy === 'google' ? <ActivityIndicator color={colors.ink} /> : (
              <View style={styles.row}><GoogleIcon size={20} /><Text style={[styles.googleText, type(17)]}>Continue with Google</Text></View>
            )}
          </PressScale>
          <Text style={[styles.note, type(13)]}>
            {isDemo ? 'Demo sign-in: no real account is used yet.' : 'We only get your name and email.'}
          </Text>
        </FadeIn>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  column: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 24 },
  wrap: { flex: 1 },
  back: { alignSelf: 'flex-start', padding: 4 },
  heading: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.white, textAlign: 'center' },
  sub: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: 'rgba(255,255,255,0.82)', marginTop: 4, textAlign: 'center' },
  buttons: { gap: 12 },
  btn: { alignItems: 'center', justifyContent: 'center' },
  appleBtn: { backgroundColor: '#000000' },
  appleText: { fontFamily: fonts.bold, fontSize: 17, color: colors.white },
  googleBtn: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  googleText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, textAlign: 'center', marginTop: 4 },
});
