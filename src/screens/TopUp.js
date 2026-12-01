// Top up — three real channels, each credits D 5,000 in this demo and
// records a "Top Up Dalasi Wallet" transaction.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import { fmtGmd } from '../lib/format';

const OPTIONS = [
  { key: 'agent', title: 'Top-up agent', sub: 'Hand cash to any 2Rays agent', icon: 'person', bg: colors.periwinkle, tint: colors.blue },
  { key: 'bank', title: 'Bank transfer', sub: 'Move dalasi from your bank account', icon: 'bank', bg: colors.paleRed, tint: colors.brandRed },
  { key: 'card', title: 'Debit card', sub: 'Instant card top-up in the app', icon: 'wallet', bg: colors.paleYellow, tint: colors.orange },
];

export default function TopUp() {
  const nav = useNavigation();
  const { dispatch } = useStore();

  const topUp = (opt) => {
    Alert.alert(
      'Confirm top-up',
      'Demo: D 5,000 will be added to your balance.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add D 5,000',
          onPress: () => {
            const tx = {
              id: 'tx' + Date.now(),
              type: 'topup',
              title: 'Top Up Dalasi Wallet',
              provider: opt.title,
              amount: 5000,
              date: new Date().toISOString(),
            };
            dispatch({ type: 'ADD_TX', tx, delta: 5000 });
            nav.goBack();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
            <WIcon name="back" size={24} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.title}>Top up</Text>
        </View>
        <Text style={styles.sub}>Add dalasi to your 2Rays balance.{"\n"}Channels available across The Gambia.</Text>

        {OPTIONS.map((o) => (
          <TouchableOpacity key={o.key} style={styles.card} activeOpacity={0.75} onPress={() => topUp(o)} accessibilityLabel={o.title}>
            <View style={[styles.circle, { backgroundColor: o.bg }]}>
              <WIcon name={o.icon} size={26} color={o.tint} />
            </View>
            <View style={styles.mid}>
              <Text style={styles.cardTitle}>{o.title}</Text>
              <Text style={styles.cardSub}>{o.sub}</Text>
            </View>
            <WIcon name="chevron" size={22} color={colors.grayBlue} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 12 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, lineHeight: 20, marginBottom: 18 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  mid: { flex: 1, marginLeft: 14, marginRight: 8 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  cardSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 3 },
});
