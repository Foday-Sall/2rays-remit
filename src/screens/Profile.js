// Profile: identity card + PIN management + logout.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import Logo from '../components/Logo';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import { fmtNational } from '../lib/format';

export default function Profile() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { profile } = state;
  const initials = (profile.name || '2R')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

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

  const Row = ({ icon, label, sub, onPress, tint = colors.blue, bg = colors.periwinkle }) => (
    <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={onPress} accessibilityLabel={label}>
      <View style={[styles.rowIcon, { backgroundColor: bg }]}>
        <WIcon name={icon} size={22} color={tint} />
      </View>
      <View style={styles.rowMid}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <WIcon name="chevron" size={20} color={colors.grayBlue} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={() => nav.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
          >
            <WIcon name="back" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.title}>Settings</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.name}>{profile.name || '2Rays user'}</Text>
          <Text style={styles.phone}>+1 {fmtNational(profile.phone)}</Text>
          <View style={styles.walletChip}>
            <Logo width={64} showWord={false} />
            <View>
              <Text style={styles.chipTitle}>2Rays wallet</Text>
              <Text style={styles.chipSub}>Gambian payout wallet · GMD</Text>
            </View>
          </View>
        </View>

        <Row icon="lock" label="Change PIN" sub="Set a new 4-digit unlock PIN" onPress={() => nav.navigate('CreatePin', {})} tint={colors.brandRed} bg={colors.paleRed} />
        <Row icon="help" label="Help & support" sub="WhatsApp-style in-app support" onPress={() => Alert.alert('2Rays support', 'In this demo, support is not staffed.')} tint={colors.orange} bg={colors.paleYellow} />
        <Row icon="info" label="About 2Rays" sub="v1.1.0 · demo build" onPress={() => Alert.alert('2Rays', 'A demo mobile-money app styled after the Wave super-app, with wallet payouts to Wave, QMoney, Nafa and Afrimoney.')} />

        <TouchableOpacity style={styles.logout} activeOpacity={0.75} onPress={logout} accessibilityLabel="Log out">
          <WIcon name="transfer" size={22} color={colors.brandRed} />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  backButton: { width: 48, height: 48, alignItems: 'flex-start', justifyContent: 'center', marginRight: 4 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 22,
    alignItems: 'center',
    marginBottom: 18,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.black, fontSize: 26, color: '#FFFFFF' },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 12 },
  phone: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginTop: 3 },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 16,
  },
  chipTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginLeft: 12 },
  chipSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.grayBlue, marginLeft: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 16,
    marginBottom: 12,
  },
  rowIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  rowMid: { flex: 1, marginLeft: 14, marginRight: 8 },
  rowLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  rowSub: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.grayBlue, marginTop: 2 },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F3D6D6',
    padding: 16,
    marginTop: 6,
  },
  logoutText: { fontFamily: fonts.bold, fontSize: 15, color: colors.brandRed, marginLeft: 12 },
});
