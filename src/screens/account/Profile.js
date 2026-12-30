import React from 'react';
import ScreenHeader from '../../components/ui/ScreenHeader';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import PressableOpacity from '../../components/ui/PressableOpacity';
import { useNavigation } from '@react-navigation/native';
import WIcon from '../../components/ui/Icon';
import { FadeIn, StaggerIn, PressScale } from '../../components/ui/Motion';
import Page from '../../components/ui/Page';
import { useStore } from '../../store';
import { colors, fonts } from '../../theme';
import { fmtNational } from '../../utils/phoneFormat';
import { fmtUsd } from '../../utils/money';
import { fetchLimits } from '../../services/send/limits';
import { closeAccount } from '../../services/account/account';

const APP_VERSION = '1.5.0';

const soon = (title, message) => () => Alert.alert(title, message);

const showLimits = async () => {
  const now = await fetchLimits().catch(() => null);
  Alert.alert('Your limits', now
    ? `Each transfer: up to ${fmtUsd(now.maxUsd)}\nIn 24 hours: up to ${fmtUsd(now.dailyUsd)}\nIn 30 days: up to ${fmtUsd(now.monthlyUsd)}\n\nYou can send ${fmtUsd(now.leftUsd)} right now.`
    : 'Could not load your limits. Check your connection and try again.');
};

function Row({ icon, label, onPress }) {
  return (
    <PressScale onPress={onPress} accessibilityLabel={label} style={styles.row}>
      <WIcon name={icon} size={26} color={colors.ink} style={styles.rowIcon} />
      <Text style={styles.rowLabel}>{label}</Text>
    </PressScale>
  );
}

export default function Profile() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { profile } = state;

  const logout = () => {
    Alert.alert('Log out?', 'Your transfers stay safe in your account. Sign in again to see them.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'LOGOUT' });
          nav.reset({ index: 0, routes: [{ name: 'Welcome' }] });
        },
      },
    ]);
  };

  const close = async () => {
    try {
      await closeAccount();
    } catch (e) {
      Alert.alert('Not closed', e.message);
      return;
    }
    dispatch({ type: 'LOGOUT' });
    nav.reset({ index: 0, routes: [{ name: 'Welcome' }] });
    Alert.alert('Account closed', 'Your account and personal details were deleted.');
  };

  const askToClose = () => {
    Alert.alert('Close your account?', 'This cannot be undone. Your sign-in and personal details are deleted. Records of money you sent are kept because the law requires it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete my account', style: 'destructive', onPress: close },
    ]);
  };

  return (
    <Page>
      <FadeIn style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <StaggerIn step={60}>
          <ScreenHeader title="Settings" style={styles.header} />

          <Text style={styles.sectionLabel}>Share</Text>
          <View style={styles.card}>
            <Row
              icon="share"
              label="Invite a friend to join 2Rays Remit"
              onPress={soon('Invite a friend', 'Invitations are coming soon.')}
            />
            <Row icon="sparkle" label="Redeem promo code" onPress={soon('Promo codes', 'Promo codes are coming soon.')} />
          </View>

          <Text style={styles.sectionLabel}>Support</Text>
          <View style={styles.card}>
            <Row icon="call" label="Contact support" onPress={soon('2Rays support', 'Support chat is coming soon.')} />
            <Row icon="assignment" label="Check limits" onPress={showLimits} />
          </View>

          <Text style={styles.sectionLabel}>Security</Text>
          <View style={styles.card}>
            <Row icon="assignment" label="Verify your identity" onPress={() => nav.navigate('VerifyIdentity')} />
            <Row icon="smartphone" label="Your connected devices" onPress={() => nav.navigate('Devices')} />
            <Row icon="security" label="Reset secret code" onPress={() => nav.navigate('ResetPin')} />
          </View>

          <View style={[styles.card, styles.logoutCard]}>
            <PressScale onPress={logout} accessibilityLabel="Log out" style={styles.row}>
              <WIcon name="logout" size={26} color={colors.ink} style={styles.rowIcon} />
              <Text style={styles.rowLabel}>
                Log out{profile.phone ? <Text style={styles.muted}> ({fmtNational(profile.phone)})</Text> : null}
              </Text>
            </PressScale>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Version {APP_VERSION}</Text>
            <Text style={styles.footerText}>
              <Text accessibilityRole="link" onPress={() => nav.navigate('Legal', { doc: 'terms' })}>Terms & Conditions</Text>
              {'   |   '}
              <Text accessibilityRole="link" onPress={() => nav.navigate('Legal', { doc: 'privacy' })}>Privacy Policy</Text>
            </Text>
            <PressableOpacity onPress={askToClose} accessibilityRole="button">
              <Text style={styles.closeLink}>Close my 2Rays Remit account</Text>
            </PressableOpacity>
          </View>
        </StaggerIn>
        </ScrollView>
      </FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backButton: { width: 48, height: 48, alignItems: 'flex-start', justifyContent: 'center', marginRight: 4 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    marginBottom: 22,
    overflow: 'hidden',
  },
  logoutCard: { marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 20 },
  rowIcon: { marginRight: 26 },
  rowLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  muted: { color: colors.grayBlue },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.grayBlue,
    marginLeft: 4,
    marginBottom: 10,
  },
  footer: { alignItems: 'center', marginTop: 18 },
  footerText: { fontFamily: fonts.regular, fontSize: 16, color: colors.grayBlue, marginBottom: 8 },
  closeLink: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.grayBlue,
    textDecorationLine: 'underline',
    marginTop: 4,
  },
});
