// Your connected devices: how many other sign-ins the server knows about, and a way to end them.
import React, { useEffect, useState } from 'react';
import ScreenHeader from '../../components/ui/ScreenHeader';
import { View, Text, StyleSheet, ScrollView, Platform, Alert } from 'react-native';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { useNavigation } from '@react-navigation/native';
import WIcon from '../../components/ui/Icon';
import { Page, FadeIn, StaggerIn } from '../../components/ui/Motion';
import { colors, fonts } from '../../theme';
import { authClient } from '../../services/authClient';
import { API_URL } from '../../services/config';

export default function Devices() {
  const nav = useNavigation();
  const [others, setOthers] = useState(null); // unknown until the server answers
  const [busy, setBusy] = useState(false);
  const deviceName = Platform.OS === 'web' ? 'This browser' : Platform.OS === 'ios' ? 'iPhone' : 'Android phone';

  useEffect(() => {
    if (!API_URL) return;
    authClient.listSessions().then(({ data }) => data && setOthers(Math.max(0, data.length - 1))).catch(() => {});
  }, []);

  const signOutOthers = async () => {
    if (!API_URL) return Alert.alert('Demo', 'There are no other devices in the demo.');
    setBusy(true);
    const { error } = await authClient.revokeOtherSessions().catch((e) => ({ error: e }));
    setBusy(false);
    if (!error) setOthers(0);
    Alert.alert(error ? 'Not signed out' : 'Done', error ? 'Could not do that. Log out, sign in again, then retry.' : 'Your other devices were signed out.');
  };

  const ask = () => Alert.alert('Sign out other devices?', 'They will need to sign in again. This device stays signed in.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: signOutOthers },
  ]);

  return (
    <Page>
      <FadeIn style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <StaggerIn step={90}>
          <ScreenHeader title="Your connected devices" style={styles.header} />

          <View style={[styles.card, styles.deviceCard]}>
            <View style={styles.deviceIcon}>
              <WIcon name="smartphone" size={28} color={colors.grayBlue} />
              <View style={styles.checkBadge}>
                <Text style={styles.checkText}>✓</Text>
              </View>
            </View>
            <View style={styles.deviceText}>
              <Text style={styles.deviceName}>{deviceName}</Text>
              <Text style={styles.deviceSub}>This device</Text>
            </View>
          </View>
          <Text style={styles.helper}>
            {others === null ? 'If you lost a phone or used a shared computer, sign it out here.'
              : others === 0 ? 'No other device is signed in.'
              : `Signed in on ${others} other ${others === 1 ? 'device' : 'devices'}.`}
          </Text>
          <PrimaryButton label={busy ? 'Signing out...' : 'Sign out other devices'} disabled={busy || others === 0} onPress={ask} />
        </StaggerIn>
        </ScrollView>
      </FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  backButton: { width: 48, height: 48, alignItems: 'flex-start', justifyContent: 'center', marginRight: 4 },
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 35, color: colors.ink, flexShrink: 1 },
  card: { backgroundColor: colors.white, borderRadius: 20, marginBottom: 12, overflow: 'hidden' },
  helper: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: colors.grayBlue,
    paddingHorizontal: 6,
    marginTop: 10,
    marginBottom: 22,
  },
  deviceCard: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 18 },
  deviceIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.cyan,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { color: '#FFFFFF', fontSize: 13, fontFamily: fonts.bold },
  deviceText: { flex: 1, marginLeft: 18 },
  deviceName: { fontFamily: fonts.regular, fontSize: 20, color: colors.ink },
  deviceSub: { fontFamily: fonts.regular, fontSize: 16, color: colors.grayBlue, marginTop: 2 },
});
