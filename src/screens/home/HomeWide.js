// Home on a laptop: greeting and Send button, recent transfers, and a side column to send again.
// Phones and tablets use HomeScreen's own layout.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import TransactionRow from '../../components/transactions/TransactionRow';
import ProviderLogo from '../../components/brand/ProviderLogo';
import WIcon from '../../components/ui/Icon';
import { USFlag, GambiaFlag } from '../../components/brand/Flags';
import { FadeIn } from '../../components/ui/Motion';
import { WALLETS } from '../../utils/providers';
import { displayPhone, isGambianPhone } from '../../utils/phone';
import { colors, fonts } from '../../theme';

// The last few different people paid, so sending again is one click.
export function recentPeople(txs, max = 4) {
  const seen = new Map();
  for (const tx of txs) {
    const phone = tx.contactPhone;
    if (phone && !tx.accountNumber && isGambianPhone(phone) && !seen.has(phone)) seen.set(phone, { name: tx.contactName, phone });
    if (seen.size === max) break;
  }
  return [...seen.values()];
}

const card = ({ hovered }) => [styles.person, hovered && styles.hovered];

export default function HomeWide({ firstName, rate, updated, txs, nav }) {
  const people = recentPeople(txs);
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <FadeIn>
        <View style={styles.top}>
          <View>
            <Text style={styles.hello}>{firstName ? `Hi ${firstName}` : 'Welcome'}</Text>
            <Text style={styles.headline}>Send money home</Text>
          </View>
          <Pressable onPress={() => nav.navigate('SendMoney')} accessibilityRole="button" style={({ hovered, pressed }) => [styles.send, hovered && styles.sendHover, pressed && styles.pressed]}>
            <WIcon name="sendplane" size={18} color={colors.white} />
            <Text style={styles.sendText}>Send money</Text>
          </Pressable>
        </View>
      </FadeIn>

      <View style={styles.columns}>
        <FadeIn delay={80} style={styles.main}>
          <View style={styles.head}>
            <Text style={styles.title}>Recent transfers</Text>
            {txs.length ? <Pressable onPress={() => nav.navigate('History')} accessibilityRole="button"><Text style={styles.all}>See all</Text></Pressable> : null}
          </View>
          {txs.length === 0 ? <Text style={styles.empty}>No transfers yet. Click "Send money" to send your first one.</Text> : txs.slice(0, 8).map((tx) => (
            <View key={tx.id} style={styles.row}>
              <TransactionRow tx={tx} compact onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
            </View>
          ))}
        </FadeIn>

        <FadeIn delay={160} style={styles.aside}>
          <View style={styles.rateCard}>
            <Text style={styles.rateLabel}>Today's rate</Text>
            <View style={styles.rate}>
              <USFlag size={22} />
              <Text style={styles.rateText}>$1 = D {rate.toFixed(2)}</Text>
              <GambiaFlag size={22} />
            </View>
            {updated ? <Text style={styles.rateTime}>{updated}</Text> : null}
          </View>

          {people.length ? (
            <View style={styles.block}>
              <Text style={styles.label}>Send again</Text>
              {people.map((p) => (
                <Pressable key={p.phone} onPress={() => nav.navigate('Wallets', { contact: p })} accessibilityRole="button" accessibilityLabel={`Send to ${p.name}`} style={card}>
                  <View style={styles.avatar}><Text style={styles.initial}>{/^[A-Za-z]/.test(p.name) ? p.name[0].toUpperCase() : '#'}</Text></View>
                  <View style={styles.who}>
                    <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.phone}>{displayPhone(p.phone)}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}

          <View style={styles.block}>
            <Text style={styles.label}>They can receive on</Text>
            <View style={styles.wallets}>
              {WALLETS.map((w) => <ProviderLogo key={w.id} xml={w.svg} size={38} radius={11} fit={!!w.fit} />)}
              <View style={styles.bank}><WIcon name="bank" size={20} color={colors.blue} /></View>
            </View>
          </View>
        </FadeIn>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 40, paddingTop: 28, paddingBottom: 48 },
  top: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24 },
  hello: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  headline: { fontFamily: fonts.black, fontSize: 40, lineHeight: 46, color: colors.ink },
  send: { height: 52, paddingHorizontal: 28, borderRadius: 26, backgroundColor: colors.blue, flexDirection: 'row', alignItems: 'center', gap: 10 },
  sendHover: { opacity: 0.9, transform: [{ translateY: -1 }] },
  pressed: { transform: [{ scale: 0.98 }] },
  sendText: { fontFamily: fonts.bold, fontSize: 17, color: colors.white },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 40, marginTop: 36 },
  main: { flex: 1 },
  aside: { width: 280, gap: 28 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  all: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  row: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  empty: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray, paddingVertical: 20 },
  rateCard: { backgroundColor: colors.blue, borderRadius: 24, padding: 20 },
  rateLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.periwinkle },
  rate: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  rateText: { fontFamily: fonts.black, fontSize: 24, color: colors.white },
  rateTime: { fontFamily: fonts.regular, fontSize: 12, color: colors.periwinkle, marginTop: 8 },
  block: { gap: 6 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.gray, marginBottom: 4 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 14 },
  hovered: { backgroundColor: colors.bg },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.bold, fontSize: 16, color: colors.blue },
  who: { flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  phone: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray },
  wallets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bank: { width: 38, height: 38, borderRadius: 11, borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
});
