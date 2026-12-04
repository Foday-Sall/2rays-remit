// Email entry (demo mode): any valid email continues to the email code
// screen — no real email is sent, the demo code is shown on the next screen.
import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, Alert, useWindowDimensions, Pressable,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import WIcon from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmailEntry() {
  const nav = useNavigation();
  const route = useRoute();
  const profile = route.params?.profile || { name: '' };
  const [email, setEmail] = useState('');
  const { width } = useWindowDimensions();

  const valid = EMAIL_RE.test(email.trim());

  const next = () => {
    if (!valid) {
      Alert.alert('Check your email', 'Enter a valid email address.');
      return;
    }
    nav.navigate('EmailOtp', { email: email.trim(), profile });
  };

  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FadeIn style={{ flex: 1 }}><ScrollView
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
          <View style={styles.chip}>
            <Text style={styles.chipLabel}>Demo mode — no real email is sent.</Text>
          </View>
        </ScrollView></FadeIn>
        <View style={styles.footer}>
          <PrimaryButton label="Continue" onPress={next} disabled={!valid} />
        </View>
      </KeyboardAvoidingView>
    </Page>
  );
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
  chip: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', flexShrink: 1,
    backgroundColor: '#EEF4FF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginTop: 20,
  },
  chipLabel: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.grayBlue, flexShrink: 1 },
  footer: { padding: 24 },
});
