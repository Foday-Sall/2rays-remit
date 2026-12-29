// Your connected devices: lock the account to this phone, and let in a new one when you choose.
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Platform, Alert, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import ScreenHeader from '../../components/ui/ScreenHeader';
import WIcon from '../../components/ui/Icon';
import { Page, FadeIn } from '../../components/ui/Motion';
import { colors, fonts } from '../../theme';
import { api } from '../../services/api';
import { authClient } from '../../services/authClient';
import { API_URL } from '../../services/config';
import { deviceName } from '../../services/device';

const NAME = '2Rays Remit';

export default function Devices() {
  const [info, setInfo] = useState({ locked: false, lockedHere: false, devices: [] });
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!API_URL) return;
    api('/devices').then((res) => res.ok && setInfo(res.body)).catch(() => {});
  }, []));

  // A browser forgets who it is when its data is cleared, so only a phone may hold the lock.
  const phoneOnly = Platform.OS === 'web' && !!API_URL;

  const send = async (path, options, failed) => {
    setBusy(true);
    const res = await api(path, options);
    setBusy(false);
    if (res.ok) setInfo(res.body);
    else Alert.alert(failed, res.body.error || 'Check your connection and try again.');
    return res.ok;
  };

  const setLock = async (locked) => {
    if (!API_URL) return setInfo((now) => ({ ...now, locked, lockedHere: locked }));
    const done = await send('/devices/lock', { method: 'PUT', body: { locked } }, locked ? 'Not locked' : 'Not unlocked');
    if (done && locked) await authClient.revokeOtherSessions().catch(() => {});
  };

  const toggle = (value) => {
    if (!value) return setLock(false);
    Alert.alert(`Lock ${NAME} account to this device?`, `If you lock your ${NAME} account to this device, you will be logged out of other devices that you're currently connected to.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Lock', onPress: () => setLock(true) },
    ]);
  };

  const here = info.devices.find((d) => d.current);
  const others = info.devices.filter((d) => !d.current && (info.lockedHere ? true : d.approved));
  const note = phoneOnly && !info.locked ? `You can turn this on in the ${NAME} phone app.`
    : info.locked && info.lockedHere ? `Your ${NAME} account is locked to this device. If you want to connect another device to this ${NAME} account, you will have to approve it on this device first.`
    : info.locked ? `Your ${NAME} account is locked to another phone. Only that phone can change this.`
    : `If you lock your ${NAME} account to this device, you will be logged out of other devices that you're currently connected to.`;

  return (
    <Page>
      <FadeIn style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ScreenHeader title="Your connected devices" style={styles.header} titleStyle={styles.title} />

          <View style={[styles.card, styles.lockRow]}>
            <Text style={styles.lockLabel}>Lock {NAME} account to this device</Text>
            <Switch
              value={info.locked}
              onValueChange={toggle}
              disabled={busy || phoneOnly || (info.locked && !info.lockedHere)}
              trackColor={{ false: '#D9DEE8', true: colors.blue }}
              thumbColor="#FFFFFF"
              activeThumbColor="#FFFFFF"
              accessibilityLabel="Lock account to this device"
            />
          </View>
          <Text style={styles.helper}>{note}</Text>

          <Device name={here?.name || deviceName()} sub="This device" trusted={here ? here.approved : true} />
          {others.map((d) => (
            <Device key={d.ref} name={d.name} sub={d.approved ? 'Connected' : 'Waiting for you to approve'} trusted={d.approved}>
              {!d.approved ? (
                <Pressable style={styles.approve} disabled={busy} onPress={() => send(`/devices/${d.ref}/approve`, { method: 'POST' }, 'Not approved')} accessibilityRole="button" accessibilityLabel={`Approve ${d.name}`}>
                  <Text style={styles.approveText}>Approve</Text>
                </Pressable>
              ) : null}
            </Device>
          ))}
        </ScrollView>
      </FadeIn>
    </Page>
  );
}

function Device({ name, sub, trusted, children }) {
  return (
    <View style={[styles.card, styles.deviceCard]}>
      <View style={styles.deviceIcon}>
        <WIcon name="smartphone" size={28} color={colors.grayBlue} />
        {trusted ? <View style={styles.checkBadge}><Text style={styles.checkText}>✓</Text></View> : null}
      </View>
      <View style={styles.deviceText}>
        <Text style={styles.deviceName}>{name}</Text>
        <Text style={styles.deviceSub}>{sub}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },
  header: { marginBottom: 20 },
  title: { fontSize: 22, lineHeight: 28 },
  card: { backgroundColor: colors.white, borderRadius: 16, marginBottom: 14 },
  lockRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 22 },
  lockLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, marginRight: 12 },
  helper: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.grayBlue, paddingHorizontal: 18, marginTop: 4, marginBottom: 26 },
  deviceCard: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 20 },
  deviceIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  checkBadge: { position: 'absolute', right: -2, bottom: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.cyan, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#FFFFFF', fontSize: 12, fontFamily: fonts.bold },
  deviceText: { flex: 1, marginLeft: 20 },
  deviceName: { fontFamily: fonts.regular, fontSize: 18, color: colors.ink },
  deviceSub: { fontFamily: fonts.regular, fontSize: 15, color: colors.grayBlue, marginTop: 2 },
  approve: { backgroundColor: colors.blue, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 10, marginLeft: 8 },
  approveText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
});
