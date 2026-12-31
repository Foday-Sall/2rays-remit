// Deleting cannot be undone, so it takes a typed word and then one last question.
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import ScreenHeader from '../../components/ui/ScreenHeader';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { FadeIn } from '../../components/ui/Motion';
import Page from '../../components/ui/Page';
import { useStore } from '../../store';
import { colors, fonts } from '../../theme';
import { closeAccount } from '../../services/account/account';

const WORD = 'DELETE';
const DELETED = ['Your sign-in and your PIN', 'Your ID photos and connected devices', 'Transfers you started but did not pay for'];
const KEPT = 'Records of money you sent, with your legal name and date of birth, because the law requires it.';

export default function CloseAccount() {
  const nav = useNavigation();
  const { dispatch } = useStore();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = typed.trim().toUpperCase() === WORD;

  const close = async () => {
    setBusy(true);
    try {
      await closeAccount();
    } catch (e) {
      setBusy(false);
      Alert.alert('Account not deleted', e.message);
      return;
    }
    dispatch({ type: 'LOGOUT' });
    nav.reset({ index: 0, routes: [{ name: 'Welcome' }] });
    Alert.alert('Account deleted', 'Your account and personal details were deleted.');
  };

  const ask = () => {
    Alert.alert('Are you sure?', 'Your account will be deleted now. This cannot be undone.', [
      { text: 'Keep my account', style: 'cancel' },
      { text: 'Yes, delete it', style: 'destructive', onPress: close },
    ]);
  };

  return (
    <Page>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <FadeIn style={styles.fill}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <ScreenHeader title="Delete your account" style={styles.header} titleStyle={styles.title} />
            <Text style={styles.lead}>This cannot be undone. You will not be able to sign in to this account again.</Text>
            <View style={styles.card}>
              <Text style={styles.heading}>What is deleted</Text>
              {DELETED.map((line) => <Text key={line} style={styles.line}>{line}</Text>)}
              <Text style={[styles.heading, styles.next]}>What is kept</Text>
              <Text style={styles.line}>{KEPT}</Text>
            </View>
            <Text style={styles.label}>Type {WORD} to continue</Text>
            <TextInput
              style={[styles.input, ready && styles.inputReady]}
              value={typed}
              onChangeText={setTyped}
              editable={!busy}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              maxLength={12}
              accessibilityLabel={`Type ${WORD} to continue`}
            />
            <PrimaryButton label={busy ? 'Deleting...' : 'Delete my account'} onPress={ask} disabled={!ready || busy} style={ready && !busy && styles.danger} />
          </ScrollView>
        </FadeIn>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  header: { marginBottom: 12 },
  title: { fontSize: 24, lineHeight: 30 },
  lead: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.ink, marginBottom: 20 },
  card: { backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 22, paddingVertical: 20, marginBottom: 26 },
  heading: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginBottom: 6 },
  next: { marginTop: 14 },
  line: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 24, color: colors.grayBlue },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginBottom: 8 },
  input: { height: 56, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: 16, fontFamily: fonts.bold, fontSize: 17, color: colors.ink, marginBottom: 16 },
  inputReady: { borderColor: colors.brandRed },
  danger: { backgroundColor: '#D42025' },
});
