// Settings: account actions, support, security and log out.
// Layout mirrors the reference Settings screen; all branding is 2Rays Remit.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import PressableOpacity from '../components/PressableOpacity';
import { useNavigation } from '@react-navigation/native';
import WIcon from '../components/Icon';
import { Page, FadeIn, StaggerIn, PressScale } from '../components/Motion';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import { fmtNational } from '../lib/format';

const APP_VERSION = '1.5.0';

const demo = (title, message) => () => Alert.alert(title, message);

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
    Alert.alert('Log out?', 'Your demo account and history will be cleared from this device.', [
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

  return (
    <Page>
      <FadeIn style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <StaggerIn step={60}>
          <View style={styles.header}>
            <PressableOpacity
              style={styles.backButton}
              activeOpacity={0.7}
              onPress={() => nav.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Back to Home"
            >
              <WIcon name="back" size={26} color={colors.ink} />
            </PressableOpacity>
            <Text style={styles.title}>Settings</Text>
          </View>

          <Text style={styles.sectionLabel}>Share</Text>
          <View style={styles.card}>
            <Row
              icon="share"
              label="Invite a friend to join 2Rays Remit"
              onPress={demo('Invite a friend', 'In this demo, invitations are not sent.')}
            />
            <Row icon="sparkle" label="Redeem promo code" onPress={demo('Promo codes', 'In this demo, promo codes are not available.')} />
          </View>

          <Text style={styles.sectionLabel}>Support</Text>
          <View style={styles.card}>
            <Row icon="call" label="Contact support" onPress={demo('2Rays support', 'In this demo, support is not staffed.')} />
            <Row
              icon="assignment"
              label="Check limits"
              onPress={demo('Limits', 'Your transfer limits are shown on the live app.')}
            />
          </View>

          <Text style={styles.sectionLabel}>Security</Text>
          <View style={styles.card}>
            <Row icon="smartphone" label="Your connected devices" onPress={() => nav.navigate('Devices')} />
            <Row icon="security" label="Reset secret code" onPress={() => nav.navigate('CreatePin', {})} />
          </View>

          <View style={[styles.card, styles.logoutCard]}>
            <PressScale onPress={logout} accessibilityLabel="Log out" style={styles.row}>
              <WIcon name="logout" size={26} color={colors.ink} style={styles.rowIcon} />
              <Text style={styles.rowLabel}>
                Log out <Text style={styles.muted}>({fmtNational(profile.phone)})</Text>
              </Text>
            </PressScale>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Version {APP_VERSION}</Text>
            <Text style={styles.footerText}>
              <Text onPress={demo('Terms & Conditions', 'Terms are shown on the live app.')}>Terms & Conditions</Text>
              {'   |   '}
              <Text onPress={demo('Privacy Notice', 'The privacy notice is shown on the live app.')}>Privacy Notice</Text>
            </Text>
            <PressableOpacity onPress={demo('Close account', 'In this demo, accounts cannot be closed.')} accessibilityRole="button">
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
  title: { fontFamily: fonts.black, fontSize: 26, color: colors.ink },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    marginBottom: 22,
    overflow: 'hidden',
  },
  logoutCard: { marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 20 },
  rowIcon: { marginRight: 26 },
  rowLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 17, color: colors.ink },
  muted: { color: colors.grayBlue },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.grayBlue,
    marginLeft: 4,
    marginBottom: 10,
  },
  footer: { alignItems: 'center', marginTop: 18 },
  footerText: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginBottom: 8 },
  closeLink: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.grayBlue,
    textDecorationLine: 'underline',
    marginTop: 4,
  },
});
