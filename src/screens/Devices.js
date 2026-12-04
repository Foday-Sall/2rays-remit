// Your connected devices: lock the account to this device and see which
// devices are signed in. Demo only: nothing is sent to a server.
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Platform, Alert } from 'react-native';
import PressableOpacity from '../components/PressableOpacity';
import { useNavigation } from '@react-navigation/native';
import WIcon from '../components/Icon';
import { Page, FadeIn, StaggerIn } from '../components/Motion';
import { colors, fonts } from '../theme';

export default function Devices() {
  const nav = useNavigation();
  const [locked, setLocked] = useState(false);
  const deviceName = Platform.OS === 'ios' ? 'iPhone' : 'Android phone';

  const toggleLock = (value) => {
    setLocked(value);
    if (value) {
      Alert.alert('Account locked', 'In this demo, other devices are not signed out.');
    }
  };

  return (
    <Page>
      <FadeIn style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <StaggerIn step={90}>
          <View style={styles.header}>
            <PressableOpacity
              style={styles.backButton}
              activeOpacity={0.7}
              onPress={() => nav.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Back to Settings"
            >
              <WIcon name="back" size={26} color={colors.ink} />
            </PressableOpacity>
            <Text style={styles.title}>Your connected devices</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.lockRow}>
              <Text style={styles.lockLabel}>Lock 2Rays Remit account to this device</Text>
              <Switch
                value={locked}
                onValueChange={toggleLock}
                trackColor={{ false: '#D9DEE8', true: colors.blue }}
                thumbColor="#FFFFFF"
                accessibilityLabel="Lock account to this device"
              />
            </View>
          </View>
          <Text style={styles.helper}>
            If you lock your 2Rays Remit account to this device, you will be logged out of other devices that you're currently
            connected to.
          </Text>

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
        </StaggerIn>
        </ScrollView>
      </FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  backButton: { width: 48, height: 48, alignItems: 'flex-start', justifyContent: 'center', marginRight: 4 },
  title: { fontFamily: fonts.black, fontSize: 26, lineHeight: 32, color: colors.ink, flexShrink: 1 },
  card: { backgroundColor: colors.white, borderRadius: 20, marginBottom: 12, overflow: 'hidden' },
  lockRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 18 },
  lockLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 17, color: colors.ink, marginRight: 12 },
  helper: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.grayBlue,
    paddingHorizontal: 6,
    marginBottom: 22,
  },
  deviceCard: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 18 },
  deviceIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EEF1F6',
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
  checkText: { color: '#FFFFFF', fontSize: 11, fontFamily: fonts.bold },
  deviceText: { flex: 1, marginLeft: 18 },
  deviceName: { fontFamily: fonts.regular, fontSize: 18, color: colors.ink },
  deviceSub: { fontFamily: fonts.regular, fontSize: 15, color: colors.grayBlue, marginTop: 2 },
});
