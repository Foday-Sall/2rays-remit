// Top up — cash & bank channels plus Gambian mobile-money wallets
// (Wave, QMoney, Nafa, Afrimoney — official logos). Each channel credits
// D 5,000 in this demo and records a "Top Up Dalasi Wallet" transaction.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import WIcon from '../components/Icon';
import ProviderLogo from '../components/ProviderLogo';
import { useStore } from '../store';
import { colors, fonts, GMD_PER_USD } from '../theme';
import { WALLETS } from '../lib/providers';

const CHANNELS = [
  { key: 'agent', title: 'Top-up agent', sub: 'Hand cash to any 2Rays agent', icon: 'person', bg: colors.periwinkle, tint: colors.blue },
  { key: 'bank', title: 'Bank transfer', sub: 'Move dalasi from your bank account', icon: 'bank', bg: colors.paleRed, tint: colors.brandRed },
  { key: 'card', title: 'Debit card', sub: 'Instant card top-up in the app', icon: 'wallet', bg: colors.paleYellow, tint: colors.orange },
];

export default function TopUp() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();

  const topUp = (opt) => {
    Alert.alert(
      'Confirm top-up',
      `Demo: D 5,000 will be added to your balance${opt.wallet ? ` via ${opt.title}` : ''}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add D 5,000',
          onPress: () => {
            const createdAt = new Date();
            const tx = {
              id: `tx${createdAt.getTime()}`,
              reference: `2R-${createdAt.getTime().toString(36).toUpperCase()}`,
              type: 'topup',
              title: 'Top Up Dalasi Wallet',
              contactName: state.profile?.name || '2Rays wallet',
              contactPhone: state.profile?.phone || '',
              provider: opt.title,
              amount: 5000,
              amountGmd: 5000,
              amountUsd: 5000 / GMD_PER_USD,
              exchangeRate: GMD_PER_USD,
              feeGmd: 0,
              balanceAfterGmd: +(state.balance + 5000).toFixed(2),
              status: 'Completed',
              date: createdAt.toISOString(),
            };
            dispatch({ type: 'ADD_TX', tx, delta: 5000 });
            nav.goBack();
          },
        },
      ]
    );
  };

  return (
    <Page edges={['top', 'right', 'bottom', 'left']} bg={colors.white}>
      <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
            <WIcon name="back" size={24} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Top up</Text>
        </View>
        <Text style={styles.sub}>Add dalasi to your 2Rays balance.{"\n"}Channels available across The Gambia.</Text>

        <Text style={styles.section}>Cash & bank</Text>
        {CHANNELS.map((o) => (
          <Pressable
            key={o.key}
            style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
            android_ripple={{ color: '#E4EDFB', borderless: false }}
            onPress={() => topUp(o)}
            accessibilityRole="button"
            accessibilityLabel={`Top up with ${o.title}`}
          >
            <View style={[styles.circle, { backgroundColor: o.bg }]}>
              <WIcon name={o.icon} size={26} color={o.tint} />
            </View>
            <View style={styles.mid}>
              <Text style={styles.cardTitle}>{o.title}</Text>
              <Text style={styles.cardSub}>{o.sub}</Text>
            </View>
            <WIcon name="chevron" size={22} color={colors.grayBlue} />
          </Pressable>
        ))}

        <Text style={styles.section}>Mobile wallets</Text>
        {WALLETS.map((w) => (
          <Pressable
            key={w.id}
            style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
            android_ripple={{ color: '#E4EDFB', borderless: false }}
            onPress={() => topUp({ title: w.name, wallet: true })}
            accessibilityRole="button"
            accessibilityLabel={`Top up from your ${w.name} wallet`}
          >
            <ProviderLogo xml={w.svg} size={56} radius={16} />
            <View style={styles.mid}>
              <Text style={styles.cardTitle}>{w.name}</Text>
              <Text style={styles.cardSub}>Instant top-up from your {w.name} wallet</Text>
            </View>
            <WIcon name="chevron" size={22} color={colors.grayBlue} />
          </Pressable>
        ))}

        <Text style={styles.note}>Demo — every channel credits D 5,000 instantly.</Text>
      </ScrollView></FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 12 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, lineHeight: 20, marginBottom: 8 },
  section: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 24, marginBottom: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    minHeight: 88,
    overflow: 'hidden',
  },
  cardPressed: { opacity: 0.8 },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  mid: { flex: 1, marginLeft: 14, marginRight: 8 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  cardSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 3 },
  note: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.grayBlue, textAlign: 'center', marginTop: 16 },
});
