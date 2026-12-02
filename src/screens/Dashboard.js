// Dashboard — the modern blue banking reference: navy strip with gear,
// gradient hero balance card, quick actions (Send / Wallets / Top Up / Bank),
// cross-border promo banner, Gambian wallet payout chips, recent activity
// list and suggested US recipients.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BalanceCard from '../components/BalanceCard';
import QuickActions from '../components/QuickActions';
import PromoBanner from '../components/PromoBanner';
import TransactionRow from '../components/TransactionRow';
import ProviderLogo from '../components/ProviderLogo';
import WIcon from '../components/Icon';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import { CONTACTS } from '../lib/contacts';
import { WALLETS } from '../lib/providers';

export default function Dashboard() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { balance, hideBalance, txs } = state;
  const recent = txs.slice(0, 3);

  return (
    <View style={styles.wrap}>
      {/* navy strip with gear (reference header) */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.navy }}>
        <View style={styles.strip}>
          <Pressable onPress={() => nav.navigate('Main', { screen: 'Profile' })} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} accessibilityLabel="Settings">
            <WIcon name="settings" size={22} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.stripTitle}>2Rays</Text>
          <View style={{ width: 22 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <BalanceCard
          balance={balance}
          hide={hideBalance}
          onToggleHide={() => dispatch({ type: 'TOGGLE_HIDE' })}
          onAddFunds={() => nav.navigate('TopUp')}
        />

        <QuickActions
          onAction={(key) => {
            if (key === 'send') nav.navigate('SendMoney');
            if (key === 'wallets') nav.navigate('Wallets');
            if (key === 'topup') nav.navigate('TopUp');
            if (key === 'bank') nav.navigate('Bank');
          }}
        />

        <PromoBanner onPress={() => nav.navigate('SendMoney')} />

        {/* wallet payout chips — official Wave / QMoney / Nafa / Afrimoney logos */}
        <Text style={styles.sectionTitle}>Send to a wallet in The Gambia</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.walletRow}>
          {WALLETS.map((w) => (
            <Pressable
              key={w.id}
              style={({ pressed }) => [styles.walletChip, pressed ? styles.chipPressed : null]}
              android_ripple={{ color: '#E4EDFB', borderless: true, radius: 34 }}
              onPress={() => nav.navigate('Wallets', { wallet: w.id })}
              accessibilityRole="button"
              accessibilityLabel={`Send to a ${w.name} wallet in The Gambia`}
            >
              <ProviderLogo xml={w.svg} size={56} radius={18} />
              <Text style={styles.walletName} numberOfLines={1}>{w.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* recent activity card */}
        <View style={styles.activityHead}>
          <Text style={styles.sectionTitle}>Recent activity</Text>
          <Text style={styles.seeAll} onPress={() => nav.navigate('Main', { screen: 'History' })}>
            See all
          </Text>
        </View>
        <View style={styles.activityCard}>
          {recent.map((tx, i) => (
            <View key={tx.id}>
              <TransactionRow tx={tx} compact />
              {i < recent.length - 1 ? <View style={styles.hairline} /> : null}
            </View>
          ))}
        </View>

        {/* suggested recipients (contacts reference style) */}
        <Text style={styles.sectionTitle}>Send to someone in the USA</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sendRow}>
          {CONTACTS.slice(0, 6).map((c) => (
            <Pressable
              key={c.id}
              style={({ pressed }) => [styles.sendChip, pressed ? styles.chipPressed : null]}
              android_ripple={{ color: '#E4EDFB', borderless: true, radius: 32 }}
              onPress={() => nav.navigate('Amount', { contact: c })}
              accessibilityLabel={`Send to ${c.name}`}
            >
              <Text style={styles.chipAvatar}>{c.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</Text>
              <Text style={styles.chipName} numberOfLines={1}>{c.name.split(' ')[0]}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  strip: {
    backgroundColor: colors.navy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 46,
  },
  stripTitle: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF', letterSpacing: 0.5 },
  scroll: { padding: 16, paddingBottom: 32 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 19, color: colors.blue, marginTop: 28, marginBottom: 12 },
  activityHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
  seeAll: { fontFamily: fonts.regular, fontSize: 14, color: colors.blue },
  activityCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: 'hidden',
  },
  hairline: { height: 1, backgroundColor: colors.hairline, marginLeft: 76 },
  walletRow: { paddingRight: 8 },
  walletChip: { alignItems: 'center', marginRight: 16, width: 64 },
  walletName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink, marginTop: 8 },
  chipPressed: { opacity: 0.7 },
  sendRow: { paddingRight: 8 },
  sendChip: { alignItems: 'center', marginRight: 14, width: 64 },
  chipAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.periwinkle,
    color: colors.blue,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontFamily: fonts.bold,
    fontSize: 18,
    overflow: 'hidden',
  },
  chipName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink, marginTop: 8 },
});
