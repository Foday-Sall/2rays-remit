// Asked once after Apple or Google: the name and birth date exactly as on the person's ID.
import React, { useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { FadeIn, useResponsive } from '../../components/ui/Motion';
import PrimaryButton from '../../components/ui/PrimaryButton';
import WIcon from '../../components/ui/Icon';
import BrandScene, { useScene } from '../../components/brand/BrandScene';
import { USFlag, GambiaFlag } from '../../components/brand/Flags';
import Svg, { Path } from 'react-native-svg';
import { birthDate, ageOn } from '../../utils/legalDetails';
import { saveProfile } from '../../services/legalProfile';
import { colors, fonts } from '../../theme';

function Field({ label, inputRef, style, ...input }) {
  const { ui } = useResponsive();
  const [focused, setFocused] = useState(false);
  return (
    <View style={style}>
      <Text style={[styles.label, { fontSize: 13 * ui }]}>{label}</Text>
      <TextInput
        ref={inputRef}
        style={[styles.input, { height: 56 * ui, fontSize: 17 * ui }, focused && styles.inputOn]}
        placeholderTextColor={colors.grayBlue}
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...input}
      />
    </View>
  );
}

export default function LegalDetails() {
  const nav = useNavigation();
  const { ui, isTablet, height } = useResponsive();
  const { compactSheet, logoTop } = useScene();
  const short = height < 700;
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { name = '', auth, demo } = useRoute().params || {};
  const [given = '', ...rest] = name === 'Demo User' ? [] : name.split(' ');
  const [first, setFirst] = useState(given);
  const [last, setLast] = useState(rest.join(' '));
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');
  const [year, setYear] = useState('');
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const dayRef = useRef(null);
  const yearRef = useRef(null);

  const date = birthDate(month, day, year);
  const tooYoung = !!date && ageOn(date) < 18;
  const badDate = year.length === 4 && !date;
  const ready = !!first.trim() && !!last.trim() && !!date && !tooYoung && agreed;

  const digits = (set, next) => (text) => {
    const clean = text.replace(/\D/g, '');
    set(clean);
    if (next && clean.length === 2) next.current?.focus();
  };

  const submit = async () => {
    setBusy(true);
    const details = { firstName: first.trim(), lastName: last.trim(), birthDate: date };
    try {
      if (!demo) await saveProfile(details);
      nav.navigate('CreatePin', { profile: { name: `${details.firstName} ${details.lastName}` }, auth });
    } catch (e) {
      Alert.alert('Could not save your details', e.message || 'Check your connection and try again.');
    }
    setBusy(false);
  };

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style="light" /> : null}
      <BrandScene from="open" to="compact" play={focused} />
      <View style={{ height: compactSheet }}>
        <View style={[styles.column, { top: logoTop }]}>
          <Pressable style={styles.back} onPress={() => nav.goBack()} hitSlop={14} accessibilityRole="button" accessibilityLabel="Back">
            <WIcon name="back" size={24} color={colors.white} />
          </Pressable>
        </View>
      </View>
      <KeyboardAvoidingView style={styles.grow} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={[styles.column, styles.content, { paddingBottom: Math.max(insets.bottom, 16) }, isTablet && styles.middle]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <FadeIn delay={200}>
            <View style={[styles.route, short && { marginBottom: 6 }]} accessible accessibilityLabel="From the USA to The Gambia">
              <USFlag size={44 * ui} />
              <Svg width={28 * ui} height={28 * ui} viewBox="0 0 24 24">
                <Path d="M4 12h15M13 6l6 6-6 6" stroke={colors.blue} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
              <GambiaFlag size={44 * ui} />
            </View>
            <Text style={[styles.title, { fontSize: 30 * ui }]}>Your legal name</Text>
            <Text style={[styles.sub, { fontSize: 15 * ui, lineHeight: 22 * ui }]}>Type it exactly as it appears on your ID. Money transfers require it.</Text>
          </FadeIn>
          <FadeIn delay={300} style={[styles.group, short && { marginTop: 14, gap: 8 }]}>
            <Field label="First name" value={first} onChangeText={setFirst} autoComplete="given-name" textContentType="givenName" autoCapitalize="words" maxLength={60} />
            <Field label="Last name" value={last} onChangeText={setLast} autoComplete="family-name" textContentType="familyName" autoCapitalize="words" maxLength={60} />
          </FadeIn>
          <FadeIn delay={400}>
            <Text style={[styles.section, short && { marginTop: 12, marginBottom: 6 }, { fontSize: 16 * ui }]}>Date of birth</Text>
            <View style={styles.dateRow}>
              <Field label="Month" style={styles.part} value={month} onChangeText={digits(setMonth, dayRef)} placeholder="MM" keyboardType="number-pad" maxLength={2} />
              <Field label="Day" style={styles.part} inputRef={dayRef} value={day} onChangeText={digits(setDay, yearRef)} placeholder="DD" keyboardType="number-pad" maxLength={2} />
              <Field label="Year" style={styles.year} inputRef={yearRef} value={year} onChangeText={digits(setYear)} placeholder="YYYY" keyboardType="number-pad" maxLength={4} />
            </View>
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {tooYoung ? 'You must be 18 or older to send money.' : badDate ? 'That date does not exist.' : ' '}
            </Text>
          </FadeIn>
          <View style={isTablet ? styles.gap : styles.spacer} />
          <Pressable style={styles.agree} onPress={() => setAgreed(!agreed)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
            <View style={[styles.box, agreed && styles.boxOn]}>{agreed ? <Text style={styles.tick}>✓</Text> : null}</View>
            <Text style={[styles.agreeText, { fontSize: 14 * ui, lineHeight: 20 * ui }]}>
              I agree to the{' '}
              <Text style={styles.link} onPress={() => nav.navigate('Legal', { doc: 'terms' })}>Terms</Text>
              {' '}and{' '}
              <Text style={styles.link} onPress={() => nav.navigate('Legal', { doc: 'privacy' })}>Privacy Policy</Text>
            </Text>
          </Pressable>
          <PrimaryButton label={busy ? 'Saving...' : 'Continue'} onPress={submit} disabled={!ready || busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.white },
  column: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 24 },
  content: { flexGrow: 1, paddingTop: 8 },
  back: { alignSelf: 'flex-start', padding: 4 },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.gray, marginTop: 8 },
  middle: { justifyContent: 'center' },
  route: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  gap: { height: 24 },
  group: { gap: 14, marginTop: 28 },
  label: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray, marginBottom: 6 },
  input: { height: 56, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 16, fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  inputOn: { borderColor: colors.ink },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginTop: 26, marginBottom: 10 },
  dateRow: { flexDirection: 'row', gap: 10 },
  part: { flex: 1 },
  year: { flex: 1.5 },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.brandRed, marginTop: 8, minHeight: 18 },
  spacer: { flex: 1, minHeight: 8 },
  agree: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  tick: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  agreeText: { flex: 1, fontFamily: fonts.regular, color: colors.gray },
  link: { fontFamily: fonts.bold, color: colors.blue },
});
