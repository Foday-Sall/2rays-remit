// Welcome and sign-in on one page.
import React from 'react';
import { View, Text, ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { PressScale } from '../../../src/components/ui/Motion';
import { AppleIcon } from '../../../src/components/brand/ApplePayMark';
import GoogleIcon from '../../../src/components/brand/GoogleIcon';
import useSignIn from '../../../src/screens/auth/useSignIn';
import { colors, fonts } from '../../../src/theme';
import Blue from './Blue';
import ReceiveOn from './ReceiveOn';
import { useWide } from './parts';

export default function SignIn() {
  const { busy, google, apple } = useSignIn();
  const { laptop } = useWide();
  return (
    <View style={styles.page}>
      <Blue laptop={laptop} />
      <ScrollView style={styles.side} contentContainerStyle={[styles.middle, { padding: laptop ? 48 : 28 }]}>
        <View style={styles.form}>
          <Text style={[styles.title, laptop && styles.titleBig]} accessibilityRole="header">Sign in to 2Rays</Text>
          <Text style={styles.sub}>New or returning, it is the same one tap.</Text>
          <PressScale onPress={apple} accessibilityLabel="Continue with Apple" style={[styles.button, styles.apple]}>
            {busy === 'apple' ? <ActivityIndicator color={colors.white} /> : <><AppleIcon size={22} /><Text style={[styles.text, { color: colors.white }]}>Continue with Apple</Text></>}
          </PressScale>
          <PressScale onPress={google} accessibilityLabel="Continue with Google" style={[styles.button, styles.google]}>
            {busy === 'google' ? <ActivityIndicator color={colors.ink} /> : <><GoogleIcon size={22} /><Text style={styles.text}>Continue with Google</Text></>}
          </PressScale>
          <Text style={styles.note}>We only get your name and email.</Text>
          <ReceiveOn size={40} names={false} style={styles.ways} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, flexDirection: 'row', backgroundColor: colors.white },
  side: { flex: 1 },
  middle: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  form: { width: '100%', maxWidth: 420 },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.ink },
  titleBig: { fontSize: 38 },
  sub: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, color: colors.gray, marginTop: 8, marginBottom: 28 },
  button: { height: 60, borderRadius: 30, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  apple: { backgroundColor: '#000000' },
  google: { marginTop: 14, borderWidth: 1.5, borderColor: colors.border },
  text: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, textAlign: 'center', marginTop: 16 },
  ways: { marginTop: 40, paddingTop: 24, borderTopWidth: 1, borderTopColor: colors.hairline },
});
