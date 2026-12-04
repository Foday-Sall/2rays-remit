import React, { useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import WIcon from '../components/Icon';
import ProviderLogo from '../components/ProviderLogo';
import PrimaryButton from '../components/PrimaryButton';
import { useStore } from '../store';
import { colors, fonts, FEE_GMD, GMD_PER_USD } from '../theme';
import { fmtGmd, fmtUsd } from '../lib/format';
import { BANK_LOGOS } from '../lib/providers';

export default function ConfirmSend() {
  const nav = useNavigation();
  const route = useRoute();
  const { contact, amount, amountUsd, rate, wallet, bank } = route.params || {};
  const { state, dispatch } = useStore();
  const total = +(amount + FEE_GMD).toFixed(2);
  const payoutName = wallet?.name || bank?.name || contact?.provider || '2Rays wallet';

  const sent = useRef(false); // a fast double-tap must never charge twice

  const send = () => {
    if (sent.current) return;
    if (total > state.balance) {
      Alert.alert('Not enough balance', `Your balance is ${fmtGmd(state.balance)}. Top up first.`);
      return;
    }
    sent.current = true;
    const createdAt = new Date();
    const txId = `tx${createdAt.getTime()}`;
    const tx = {
      id: txId,
      reference: `2R-${createdAt.getTime().toString(36).toUpperCase()}`,
      type: wallet ? 'wallet' : bank ? 'bank' : 'send',
      title: `Sent to ${contact.name}`,
      contactName: contact.name,
      contactPhone: contact.phone || '',
      provider: payoutName,
      amount: -amount,
      amountGmd: amount,
      amountUsd: Number(amountUsd) || amount / (Number(rate) || GMD_PER_USD),
      exchangeRate: Number(rate) || GMD_PER_USD,
      feeGmd: FEE_GMD,
      balanceAfterGmd: Math.max(0, +(state.balance - total).toFixed(2)),
      status: 'Completed',
      date: createdAt.toISOString(),
    };
    dispatch({ type: 'ADD_TX', tx, delta: -total });
    nav.replace('Sending', { contact, amount, amountUsd, rate, wallet, bank });
  };

  const Row = ({ label, value, strong = false }) => (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong ? styles.rowStrong : null]}>{value}</Text>
    </View>
  );

  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
          <WIcon name="back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.title}>Review transfer</Text>
      </View>

      <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.recipient}>
            {wallet ? <ProviderLogo xml={wallet.svg} size={50} radius={16} />
              : bank ? <ProviderLogo xml={BANK_LOGOS[bank.svg]} size={50} radius={16} />
                : <View style={styles.personAvatar}><WIcon name="person" size={23} color={colors.blue} /></View>}
            <View style={styles.recMid}>
              <Text style={styles.recName}>{contact.name}</Text>
              <Text style={styles.recSub} numberOfLines={1}>{contact.phone}</Text>
              <Text style={styles.recVia}>to {payoutName}</Text>
            </View>
          </View>
          <View style={styles.hairline} />
          <Row label="Amount" value={fmtGmd(amount)} strong />
          <Row label="Reference USD value" value={fmtUsd(amountUsd || 0)} />
          <Row label="Exchange rate" value={`1 USD = D ${(rate || 72).toFixed(2)}`} />
          <Row label="Transfer fee" value={fmtGmd(FEE_GMD)} />
          <View style={styles.hairline} />
          <Row label="Total from GMD balance" value={fmtGmd(total)} strong />
          <Row label="Recipient receives" value={`${fmtGmd(amount)} via ${payoutName}`} />
          <Row label="Estimated arrival" value="Instantly" />
        </View>
        <Text style={styles.note}>2Rays is a demo app. This confirmation does not move real money.</Text>
      </ScrollView></FadeIn>

      <View style={styles.footer}>
        <PrimaryButton label={`Send ${fmtGmd(total)}`} onPress={send} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 6 },
  back: { width: 46, height: 48, alignItems: 'flex-start', justifyContent: 'center' },
  title: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  scroll: { padding: 20, paddingBottom: 26 },
  card: { backgroundColor: colors.bg, borderRadius: 24, padding: 17 },
  recipient: { flexDirection: 'row', alignItems: 'center' },
  personAvatar: { width: 50, height: 50, borderRadius: 16, backgroundColor: colors.periwinkle, alignItems: 'center', justifyContent: 'center' },
  recMid: { marginLeft: 12, flex: 1 },
  recName: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  recSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.grayBlue, marginTop: 2 },
  recVia: { fontFamily: fonts.bold, fontSize: 12, color: colors.cyanText, marginTop: 3 },
  hairline: { height: 1, backgroundColor: colors.hairline, marginVertical: 13 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 6, gap: 10 },
  rowLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue },
  rowValue: { maxWidth: '62%', textAlign: 'right', fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  rowStrong: { fontSize: 16, color: colors.blue },
  note: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.grayBlue, textAlign: 'center', marginTop: 14 },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, borderTopWidth: 1, borderTopColor: colors.hairline },
});
