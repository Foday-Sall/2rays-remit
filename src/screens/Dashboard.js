import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BalanceCard from '../components/BalanceCard';
import QuickActions from '../components/QuickActions';
import TransactionRow from '../components/TransactionRow';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import useExchangeRate from '../lib/useExchangeRate';

export default function Dashboard() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { rate, updatedAt, source } = useExchangeRate();
  const recent = state.txs.slice(0, 3);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>YOUR 2RAYS WALLET</Text>
        <BalanceCard
          balance={state.balance}
          hide={state.hideBalance}
          onToggleHide={() => dispatch({ type: 'TOGGLE_HIDE' })}
          onSettings={() => nav.navigate('Settings')}
          rate={rate}
          rateUpdatedAt={updatedAt}
          rateSource={source}
        />

        <QuickActions
          onAction={(key) => {
            if (key === 'send') nav.navigate('SendMoney');
            if (key === 'topup') nav.navigate('TopUp');
          }}
        />

        <View style={styles.activityHead}>
          <View>
            <Text style={styles.sectionTitle}>Recent activity</Text>
            <Text style={styles.sectionSub}>Your latest wallet movements</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.seeAllButton, pressed ? styles.pressed : null]}
            onPress={() => nav.navigate('History')}
            accessibilityRole="button"
            accessibilityLabel="See all activity"
          >
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        <View style={styles.activityCard}>
          {recent.length ? recent.map((tx, i) => (
            <View key={tx.id}>
              <TransactionRow tx={tx} compact onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
              {i < recent.length - 1 ? <View style={styles.hairline} /> : null}
            </View>
          )) : (
            <Text style={styles.empty}>Your transfers will appear here.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 30 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.1, color: colors.grayBlue, marginBottom: 12, marginLeft: 3 },
  activityHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.black, fontSize: 20, color: colors.ink },
  sectionSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 3 },
  seeAllButton: { minWidth: 58, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
  seeAll: { fontFamily: fonts.bold, fontSize: 14, color: colors.blue },
  pressed: { opacity: 0.68 },
  activityCard: { backgroundColor: colors.white, borderRadius: 22, borderWidth: 1, borderColor: colors.hairline, overflow: 'hidden', paddingHorizontal: 14 },
  hairline: { height: 1, backgroundColor: colors.hairline, marginLeft: 62 },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, paddingVertical: 20 },
});
