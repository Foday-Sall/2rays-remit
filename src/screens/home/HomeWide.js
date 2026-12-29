// Home on a laptop, in the order people think: what is the rate, send, then did my last one arrive.
// The rate sits beside the Send button because it is what people check right before they send.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import TransactionRow from '../../components/transactions/TransactionRow';
import ProviderLogo from '../../components/brand/ProviderLogo';
import WIcon from '../../components/ui/Icon';
import { USFlag, GambiaFlag } from '../../components/brand/Flags';
import { FadeIn } from '../../components/ui/Motion';
import { WALLETS } from '../../utils/providers';
import { colors, fonts } from '../../theme';

export default function HomeWide({ firstName, rate, updated, txs, nav }) {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <FadeIn>
        <Text style={styles.hello}>{firstName ? `Hi ${firstName}` : 'Welcome'}</Text>
        <View style={styles.hero}>
          <View style={styles.words}>
            <Text style={styles.headline}>Send money home</Text>
            <View style={styles.rate}>
              <USFlag size={24} />
              <Text style={styles.rateText}>$1 = D {rate.toFixed(2)}</Text>
              <GambiaFlag size={24} />
            </View>
            {updated ? <Text style={styles.updated}>{updated}</Text> : null}
          </View>
          <Pressable onPress={() => nav.navigate('SendMoney')} accessibilityRole="button" style={({ hovered, pressed }) => [styles.send, hovered && styles.sendHover, pressed && styles.pressed]}>
            <View style={styles.sendIcon}><WIcon name="sendplane" size={18} color={colors.white} /></View>
            <Text style={styles.sendText}>Send money</Text>
          </Pressable>
        </View>
      </FadeIn>

      <FadeIn delay={80}>
        <View style={styles.receive}>
          <Text style={styles.label}>They can receive on</Text>
          <View style={styles.wallets}>
            {WALLETS.map((w) => <ProviderLogo key={w.id} xml={w.svg} size={36} radius={11} fit={!!w.fit} />)}
            <View style={styles.bank}><WIcon name="bank" size={19} color={colors.blue} /></View>
          </View>
        </View>
      </FadeIn>

      <FadeIn delay={140}>
        <View style={styles.head}>
          <Text style={styles.title}>Recent transfers</Text>
          {txs.length ? <Pressable onPress={() => nav.navigate('History')} accessibilityRole="button"><Text style={styles.all}>See all</Text></Pressable> : null}
        </View>
        {txs.length === 0 ? <Text style={styles.empty}>No transfers yet. Your first one will show here.</Text> : (
          <View style={styles.list}>
            {txs.slice(0, 5).map((tx, i) => (
              <View key={tx.id} style={i > 0 && styles.line}>
                <TransactionRow tx={tx} compact onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
              </View>
            ))}
          </View>
        )}
      </FadeIn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 48 },
  hello: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, marginBottom: 14 },
  hero: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24, backgroundColor: colors.blue, borderRadius: 28, paddingHorizontal: 32, paddingVertical: 30 },
  words: { flexShrink: 1 },
  headline: { fontFamily: fonts.black, fontSize: 34, lineHeight: 40, color: colors.white },
  rate: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  rateText: { fontFamily: fonts.bold, fontSize: 20, color: colors.white },
  updated: { fontFamily: fonts.regular, fontSize: 13, color: colors.periwinkle, marginTop: 8 },
  send: { height: 60, paddingLeft: 14, paddingRight: 28, borderRadius: 30, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sendHover: { transform: [{ translateY: -2 }] },
  pressed: { transform: [{ scale: 0.98 }] },
  sendIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
  sendText: { fontFamily: fonts.bold, fontSize: 18, color: colors.blue },
  receive: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, paddingHorizontal: 8 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.gray },
  wallets: { flexDirection: 'row', gap: 10 },
  bank: { width: 36, height: 36, borderRadius: 11, borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 32, marginBottom: 12, paddingHorizontal: 8 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  all: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  list: { borderRadius: 24, borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 20 },
  line: { borderTopWidth: 1, borderTopColor: colors.hairline },
  empty: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray, paddingHorizontal: 8 },
});
