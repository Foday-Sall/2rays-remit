import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, Pressable, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { FadeIn } from '../../components/ui/Motion';
import useResponsive from '../../hooks/useResponsive';
import PrimaryButton from '../../components/ui/PrimaryButton';
import CalendarCard from '../../components/ui/CalendarCard';
import WIcon from '../../components/ui/Icon';
import BrandScene, { useScene } from '../../components/brand/BrandScene';
import { USFlag, GambiaFlag } from '../../components/brand/Flags';
import Svg, { Path } from 'react-native-svg';
import { birthDate, ageOn } from '../../utils/legalDetails';
import { saveProfile } from '../../services/account/legalProfile';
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
  const { name = '', auth } = useRoute().params || {};
  const [given = '', ...rest] = name.split(' ');
  const [first, setFirst] = useState(given);
  const [last, setLast] = useState(rest.join(' '));
  const [picked, setPicked] = useState(null);
  const [calendar, setCalendar] = useState(null); // the date the open calendar shows
  const [chosen, setChosen] = useState(false); // nobody confirms a date they never touched
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const date = picked ? birthDate(String(picked.getMonth() + 1), String(picked.getDate()), String(picked.getFullYear())) : null;
  const tooYoung = !!date && ageOn(date) < 18;
  const ready = !!first.trim() && !!last.trim() && !!date && !tooYoung && agreed;

  // Nobody under 18 can send, so the calendar starts at the latest date that is allowed.
  const openCalendar = () => {
    const now = new Date();
    setChosen(!!picked);
    setCalendar(picked || new Date(now.getFullYear() - 18, now.getMonth(), now.getDate()));
  };

  const submit = async () => {
    setBusy(true);
    const details = { firstName: first.trim(), lastName: last.trim(), birthDate: date };
    try {
      await saveProfile(details);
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
            <Text style={[styles.title, { fontSize: 30 * ui }]} accessibilityRole="header">Your legal name</Text>
            <Text style={[styles.sub, { fontSize: 15 * ui, lineHeight: 22 * ui }]}>Type it exactly as it appears on your ID. Money transfers require it.</Text>
          </FadeIn>
          <FadeIn delay={300} style={[styles.group, short && { marginTop: 14, gap: 8 }]}>
            <Field label="First name" value={first} onChangeText={setFirst} autoComplete="given-name" textContentType="givenName" autoCapitalize="words" maxLength={60} />
            <Field label="Last name" value={last} onChangeText={setLast} autoComplete="family-name" textContentType="familyName" autoCapitalize="words" maxLength={60} />
          </FadeIn>
          <FadeIn delay={400}>
            <Text style={[styles.section, short && { marginTop: 12, marginBottom: 6 }, { fontSize: 16 * ui }]}>Date of birth</Text>
            <Pressable style={[styles.input, styles.dateField, { height: 56 * ui }]} onPress={openCalendar} accessibilityRole="button" accessibilityLabel="Date of birth">
              <Text style={[styles.dateText, { fontSize: 17 * ui }, !picked && styles.dateEmpty]}>
                {picked ? picked.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Choose your birth date'}
              </Text>
            </Pressable>
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {tooYoung ? 'You must be 18 or older to send money.' : ' '}
            </Text>
          </FadeIn>
          <View style={isTablet ? styles.gap : styles.spacer} />
          <Pressable style={styles.agree} onPress={() => setAgreed(!agreed)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
            <View style={[styles.box, agreed && styles.boxOn]}>{agreed ? <Text style={styles.tick}>✓</Text> : null}</View>
            <Text style={[styles.agreeText, { fontSize: 14 * ui, lineHeight: 20 * ui }]}>
              I agree to the{' '}
              <Text style={styles.link} accessibilityRole="link" onPress={() => nav.navigate('Legal', { doc: 'terms' })}>Terms</Text>
              {' '}and{' '}
              <Text style={styles.link} accessibilityRole="link" onPress={() => nav.navigate('Legal', { doc: 'privacy' })}>Privacy Policy</Text>
            </Text>
          </Pressable>
          <PrimaryButton label={busy ? 'Saving...' : 'Continue'} onPress={submit} disabled={!ready || busy} />
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal visible={!!calendar} transparent animationType="fade" onRequestClose={() => setCalendar(null)}>
        <View style={styles.dim}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCalendar(null)} accessibilityRole="button" accessibilityLabel="Close calendar" />
          {calendar ? (
            <View style={styles.sheet}>
              <CalendarCard defaultDate={calendar} startWithPicker={!picked} max={new Date()} onChange={(d) => { setCalendar(d); setChosen(true); }} />
              <PrimaryButton label="Use this date" disabled={!chosen} onPress={() => { setPicked(calendar); setCalendar(null); }} />
            </View>
          ) : null}
        </View>
      </Modal>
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
  dateField: { justifyContent: 'center' },
  dateText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  dateEmpty: { fontFamily: fonts.regular, color: colors.grayBlue },
  dim: { flex: 1, backgroundColor: 'rgba(16, 25, 56, 0.45)', justifyContent: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 360, alignSelf: 'center', gap: 12 },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginTop: 26, marginBottom: 10 },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.error, marginTop: 8, minHeight: 18 },
  spacer: { flex: 1, minHeight: 8 },
  agree: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  tick: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  agreeText: { flex: 1, fontFamily: fonts.regular, color: colors.gray },
  link: { fontFamily: fonts.bold, color: colors.blue },
});
