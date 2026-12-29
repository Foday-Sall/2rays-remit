// Home: send-only. One clear Send button, today's rate, where money can land, and recent transfers.
import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SvgXml } from 'react-native-svg';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppWindow } from '../../platform/window';
import TransactionRow from '../../components/transactions/TransactionRow';
import ProviderLogo from '../../components/brand/ProviderLogo';
import moneyPlane from '../../icons/moneyPlane';
import cashPickup from '../../icons/cashPickup';
import WIcon from '../../components/ui/Icon';
import RemitLogo from '../../components/brand/RemitLogo';
import { FadeIn, PressScale, MAX_CONTENT_WIDTH, useResponsive } from '../../components/ui/Motion';
import { USFlag, GambiaFlag } from '../../components/brand/Flags';
import { useStore } from '../../store';
import { WALLETS } from '../../utils/providers';
import { colors, fonts } from '../../theme';
import { fetchHistory } from '../../services/transfers';
import { useLivePricing, refreshPricing, timeLabel } from '../../services/pricing';

const HOME_TX_LIMIT = 20;

export default function HomeScreen() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { width } = useResponsive();
  const recent = state.txs.slice(0, HOME_TX_LIMIT);
  const firstName = (state.profile?.name || '').split(' ')[0];
  // On a laptop it is the same screen, a little wider. The side menu already has the logo and Settings.
  const { laptop } = useAppWindow();
  const gutter = { paddingHorizontal: Math.max(24, (width - (laptop ? 640 : MAX_CONTENT_WIDTH)) / 2) };
  const send = () => nav.navigate('SendMoney');
  const { pricing, updatedAt, status } = useLivePricing();
  const rateNote = status === 'cached' ? `Saved rate from ${timeLabel(updatedAt)}`
    : status === 'failed' ? 'Could not update the rate' : status === 'loading' && !updatedAt ? 'Updating rate...' : '';
  const [refreshing, setRefreshing] = React.useState(false);
  const loadHistory = useCallback(() => fetchHistory().then((txs) => txs && dispatch({ type: 'SERVER_TXS', txs })).catch(() => {}), [dispatch]);
  const onRefresh = () => { setRefreshing(true); Promise.all([refreshPricing(), loadHistory()]).finally(() => setRefreshing(false)); };

  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle('light');
      loadHistory();
      return () => StatusBar.setStyle('dark');
    }, [loadHistory])
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.white} colors={[colors.blue]} />}
      >
        <View style={[styles.hero, gutter]}>
          <View style={styles.bar}>
            <View style={styles.brand}>
              {laptop ? null : <RemitLogo width={40} onDark />}
              <View>
                {laptop ? null : <Text style={styles.brandName}>2Rays Remit</Text>}
                <Text style={[styles.hello, laptop && styles.helloLaptop]}>{firstName ? `Hi ${firstName}` : 'Welcome'}</Text>
              </View>
            </View>
            {laptop ? null : (
              <Pressable onPress={() => nav.navigate('Settings')} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Settings">
                <WIcon name="settings" size={24} color={colors.white} />
              </Pressable>
            )}
          </View>
          <FadeIn delay={40}>
            <Text style={styles.rateLabel}>Today's rate</Text>
            <View style={styles.rate}>
              <USFlag size={22} />
              <Text style={styles.rateText}>$1 = D {pricing.rate.toFixed(2)}</Text>
              <GambiaFlag size={22} />
            </View>
            {/* only said when the number above may not be today's */}
            {rateNote ? <Text style={styles.rateTime}>{rateNote}</Text> : null}
          </FadeIn>
          <FadeIn delay={120}>
            <PressScale onPress={send} accessibilityLabel="Send money" style={styles.sendButton} scaleTo={0.97}>
              <SvgXml xml={moneyPlane} width={34} height={34} />
              <Text style={styles.sendText}>Send money</Text>
            </PressScale>
          </FadeIn>
        </View>

        <View style={[styles.body, gutter]}>
          <FadeIn delay={200}>
            <Text style={styles.label}>They can receive on</Text>
            <View style={styles.wallets}>
              {WALLETS.map((w) => <ProviderLogo key={w.id} xml={w.svg} size={40} radius={12} fit={!!w.fit} />)}
              <View style={styles.bank} accessible accessibilityLabel="Bank account"><WIcon name="bank" size={20} color={colors.blue} /></View>
              <View accessible accessibilityLabel="Cash pickup"><ProviderLogo xml={cashPickup} size={40} radius={12} /></View>
            </View>
          </FadeIn>

          <FadeIn delay={260}>
            <View style={styles.activityHead}>
              <Text style={styles.sectionTitle}>Recent transfers</Text>
              {recent.length ? (
                <Pressable onPress={() => nav.navigate('History')} accessibilityRole="button" accessibilityLabel="See all transfers" style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}>
                  <Text style={styles.seeAll}>See all</Text>
                </Pressable>
              ) : null}
            </View>
          </FadeIn>

          {recent.length === 0 ? (
            <FadeIn delay={320}><Text style={styles.empty}>No transfers yet. Tap "Send money" to send your first one.</Text></FadeIn>
          ) : (
            <FadeIn delay={320}>
              <View style={styles.activityCard}>
                {recent.map((tx, i) => (
                  <View key={tx.id}>
                    <TransactionRow tx={tx} compact onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
                    {i < recent.length - 1 ? <View style={styles.line} /> : null}
                  </View>
                ))}
              </View>
            </FadeIn>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.blue },
  scroll: { flexGrow: 1, backgroundColor: colors.white },
  hero: { backgroundColor: colors.blue, paddingBottom: 28, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  bar: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  hello: { fontFamily: fonts.regular, fontSize: 13, color: colors.periwinkle },
  helloLaptop: { fontSize: 18 },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  rate: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  rateLabel: { fontFamily: fonts.regular, fontSize: 15, color: colors.periwinkle, marginTop: 8 },
  rateText: { fontFamily: fonts.black, fontSize: 28, color: colors.white },
  rateTime: { fontFamily: fonts.regular, fontSize: 12, color: colors.periwinkle, marginTop: 6 },
  sendButton: { marginTop: 22, height: 60, borderRadius: 30, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  sendText: { fontFamily: fonts.bold, fontSize: 18, color: colors.blue },
  body: { paddingTop: 24, paddingBottom: 48 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.gray, marginBottom: 10 },
  wallets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bank: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  activityHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  seeAllBtn: { minHeight: 44, justifyContent: 'center', paddingLeft: 16 },
  seeAll: { fontFamily: fonts.bold, fontSize: 16, color: colors.blue },
  activityCard: {
    backgroundColor: colors.white, borderRadius: 24, borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 16,
    shadowColor: colors.blue, shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  empty: { fontFamily: fonts.regular, color: colors.gray, fontSize: 16, lineHeight: 24, paddingVertical: 16 },
  line: { height: 1, backgroundColor: colors.hairline },
});
