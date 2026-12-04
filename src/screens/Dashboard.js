// Dashboard (home) — rebuilt to match the approved reference mockup
// (864x1152 design space): royal-indigo hero with centered balance + inline
// hide-eye, overlapping light-blue brand card, compact Send / Top Up circles,
// clean activity rows without icon circles. The indigo band covers ONLY the
// top hero (≈36% of screen height, like the reference) and ends around the
// brand card; the white body always fills the rest of every screen size.
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import QuickActions from '../components/QuickActions';
import TransactionRow from '../components/TransactionRow';
import WIcon from '../components/Icon';
import { EyeIcon, EyeOffIcon } from '../components/EyeIcon';
import RemitLogo from '../components/RemitLogo';
import { useStore } from '../store';
import { fonts } from '../theme';
import useExchangeRate from '../lib/useExchangeRate';
import { fmtGmd, fmtUsd } from '../lib/format';

const HERO = '#4F40E2'; // measured from the reference hero

export default function Dashboard() {
  const nav = useNavigation();
  const { width, height } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const { rate } = useExchangeRate();
  const validRate = Number(rate) > 0 ? Number(rate) : 74.75;
  const recent = state.txs.slice(0, 3);
  const usd = state.hideBalance ? '•••••' : fmtUsd(state.balance / validRate);

  const S = useMemo(() => width / 864, [width]);
  const s = (v) => v * S;
  const F = (v, min) => Math.max(v * S, min == null ? 11 : min);
  // Hero height tracks the reference proportion (414/1152 ≈ 36% of screen
  // height) and clamps so balance + rate never clip on short/small phones.
  const heroH = Math.min(Math.max(height * 0.36, 232), 400);

  const st = useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: HERO },
        scroll: { flexGrow: 1, paddingBottom: 0 },
        hero: {
          height: heroH,
          backgroundColor: HERO,
          paddingHorizontal: s(34),
          paddingTop: s(30),
        },
        balanceRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: s(34),
        },
        balance: { fontFamily: fonts.black, fontSize: F(61, 24), color: '#FFFFFF' },
        eye: { marginLeft: s(14), padding: s(4) },
        rate: {
          fontFamily: fonts.regular,
          fontSize: F(25, 12.5),
          color: '#D6D3FA',
          marginTop: s(10),
          textAlign: 'center',
        },
        body: {
          backgroundColor: '#FFFFFF',
          borderTopLeftRadius: s(40),
          borderTopRightRadius: s(40),
          paddingHorizontal: s(34),
          // Always fill the space below the hero — no indigo bleeding under
          // the white section on tall or short devices.
          flexGrow: 1,
          paddingBottom: 28,
        },
        promo: {
          alignSelf: 'center',
          width: s(528),
          height: s(195),
          marginTop: -s(100),
          borderRadius: s(24),
          borderWidth: 1,
          borderColor: '#DCE6F2',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: s(36),
          shadowColor: '#26358A',
          shadowOpacity: 0.1,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 3,
        },
        promoCopy: { flex: 1, marginLeft: s(28) },
        promoTitle: { fontFamily: fonts.black, color: '#14275E', fontSize: F(33, 16) },
        promoSub: { fontFamily: fonts.regular, color: '#46506B', fontSize: F(22, 11.5), marginTop: s(5) },
        activityHead: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: s(34),
          marginBottom: s(6),
        },
        sectionTitle: { fontFamily: fonts.black, color: '#14275E', fontSize: F(29, 14.5) },
        seeAll: { fontFamily: fonts.bold, color: '#ADA7F8', fontSize: F(24, 12.5) },
        line: { height: 1, backgroundColor: '#EFF2F6' },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [width, height]
  );

  return (
    <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={st.safe}>
      <StatusBar barStyle="light-content" backgroundColor={HERO} />
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={st.hero}>
          <View style={styles.topline}>
            <Pressable
              onPress={() => nav.navigate('Settings')}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <WIcon name="settings" size={32} color="#FFFFFF" />
            </Pressable>
          </View>
          <View style={st.balanceRow}>
            <Text style={st.balance}>${usd} USD</Text>
            <Pressable
              style={st.eye}
              onPress={() => dispatch({ type: 'TOGGLE_HIDE' })}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={state.hideBalance ? 'Show balance' : 'Hide balance'}
            >
              {state.hideBalance ? <EyeOffIcon size={s(42)} color="#FFFFFF" /> : <EyeIcon size={s(42)} color="#FFFFFF" />}
            </Pressable>
          </View>
          <Text style={st.rate}>
            ≈ {fmtGmd(state.balance)} GMD  ·  1 USD = D {validRate.toFixed(2)}
          </Text>
        </View>
        <View style={st.body}>
          <LinearGradient
            colors={['#F7FBFF', '#E4F1FD']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={st.promo}
          >
            <RemitLogo width={s(110)} height={s(122)} />
            <View style={st.promoCopy}>
              <Text style={st.promoTitle}>2Rays Remit</Text>
              <Text style={st.promoSub}>Send Money to The Gambia</Text>
            </View>
          </LinearGradient>
          <QuickActions style={{ marginTop: s(49) }} onAction={(key) => nav.navigate(key === 'send' ? 'SendMoney' : 'TopUp')} />
          <View style={st.activityHead}>
            <Text style={st.sectionTitle}>Recent activity</Text>
            <Pressable onPress={() => nav.navigate('History')} accessibilityRole="button" hitSlop={8}>
              <Text style={st.seeAll}>See all</Text>
            </Pressable>
          </View>
          <View>
            {recent.map((tx, i) => (
              <View key={tx.id}>
                <TransactionRow tx={tx} compact onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
                {i < recent.length - 1 ? <View style={st.line} /> : null}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topline: { flexDirection: 'row', alignItems: 'center' },
});
