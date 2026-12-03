import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import QuickActions from '../components/QuickActions';
import TransactionRow from '../components/TransactionRow';
import WIcon from '../components/Icon';
import { EyeIcon, EyeOffIcon } from '../components/EyeIcon';
import RemitLogo from '../components/RemitLogo';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import useExchangeRate from '../lib/useExchangeRate';
import { fmtGmd, fmtUsd } from '../lib/format';
import transferArt from '../lib/custom/transfer_arrows_coins_stars';

export default function Dashboard() {
  const nav = useNavigation();
  const { state, dispatch } = useStore();
  const { rate } = useExchangeRate();
  const validRate = Number(rate) > 0 ? Number(rate) : 74.75;
  const recent = state.txs.slice(0, 3);
  const usd = state.hideBalance ? '•••••' : fmtUsd(state.balance / validRate);
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#4D42E8', '#4A38D8']} style={styles.hero}>
          <View style={styles.topline}>
            <Pressable onPress={() => nav.navigate('Settings')} accessibilityRole="button" accessibilityLabel="Settings"><WIcon name="settings" size={27} color="#FFFFFF" /></Pressable>
            <Pressable onPress={() => dispatch({ type: 'TOGGLE_HIDE' })} accessibilityRole="button" accessibilityLabel={state.hideBalance ? 'Show balance' : 'Hide balance'}>{state.hideBalance ? <EyeOffIcon size={24} color="#FFFFFF" /> : <EyeIcon size={24} color="#FFFFFF" />}</Pressable>
          </View>
          <Text style={styles.balance}>${usd} USD</Text>
          <Text style={styles.rate}>≈ {fmtGmd(state.balance)} GMD  ·  1 USD = D {validRate.toFixed(2)}</Text>
        </LinearGradient>
        <View style={styles.body}>
          <View style={styles.promo}>
            <RemitLogo width={112} height={124} />
            <View style={styles.promoCopy}><Text style={styles.promoTitle}>2Rays Remit</Text><Text style={styles.promoSub}>Send Money to The Gambia</Text></View>
            <SvgXml xml={transferArt} width={150} height={82} style={styles.promoArt} />
          </View>
          <QuickActions onAction={(key) => nav.navigate(key === 'send' ? 'SendMoney' : 'TopUp')} />
          <View style={styles.activityHead}><Text style={styles.sectionTitle}>Recent activity</Text><Pressable onPress={() => nav.navigate('History')} accessibilityRole="button"><Text style={styles.seeAll}>See all</Text></Pressable></View>
          <View style={styles.activityCard}>
            {recent.map((tx, i) => <View key={tx.id}><TransactionRow tx={tx} compact onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />{i < recent.length - 1 ? <View style={styles.line} /> : null}</View>)}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingBottom: 28 },
  hero: { height: 282, paddingHorizontal: 30, paddingTop: 16, alignItems: 'center' },
  topline: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balance: { fontFamily: fonts.black, fontSize: 45, color: colors.white, marginTop: 38 },
  rate: { fontFamily: fonts.regular, fontSize: 19, color: '#DCD9FF', marginTop: 12 },
  body: { marginTop: -2, paddingHorizontal: 28, backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, minHeight: 620, paddingTop: 0 },
  promo: { height: 164, marginTop: -100, borderRadius: 20, backgroundColor: '#EFF7FF', borderWidth: 1, borderColor: '#D4D9E4', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, overflow: 'hidden', shadowColor: '#26358A', shadowOpacity: 0.13, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  promoCopy: { flex: 1, marginLeft: 12 },
  promoTitle: { fontFamily: fonts.black, color: '#10225A', fontSize: 25 },
  promoSub: { fontFamily: fonts.regular, color: '#3D475D', fontSize: 19, marginTop: 4 },
  promoArt: { position: 'absolute', right: -28, top: 30, opacity: 0.16 },
  activityHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 26, marginBottom: 8 },
  sectionTitle: { fontFamily: fonts.black, color: '#10225A', fontSize: 20 },
  seeAll: { fontFamily: fonts.bold, color: '#3C35A8', fontSize: 16 },
  activityCard: { backgroundColor: colors.white },
  line: { height: 1, backgroundColor: '#EDF0F4', marginLeft: 0 },
});
