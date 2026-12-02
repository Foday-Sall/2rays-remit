// Confirm transfer: summary card + commit action. The store deduction
// happens here; the Sending screen is the animated receipt. Recipients can
// be US contacts, Gambian mobile wallets or bank accounts.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import { USFlag } from '../components/Flags';
import ProviderLogo from '../components/ProviderLogo';
import PrimaryButton from '../components/PrimaryButton';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import { fmtGmd, fmtUsd, gmdToUsd, fmtNational, fmtGmPhone } from '../lib/format';
import { FEE_GMD } from '../theme';
import { BANK_LOGOS } from '../lib/providers';

export default function ConfirmSend() {
  const nav = useNavigation();
  const route = useRoute();
  const { contact, amount, wallet, bank } = route.params || {};
  const { state, dispatch } = useStore();
  const total = +(amount + FEE_GMD).toFixed(2);
  const toGambia = !!(wallet || bank);

  const send = () => {
    if (total > state.balance) {
      Alert.alert('Not enough balance', `Your balance is ${fmtGmd(state.balance)}. Top up first.`);
      return;
    }
    const tx = {
      id: 'tx' + Date.now(),
      type: wallet ? 'wallet' : 'send',
      title: `Sent to ${contact.name}`,
      provider: contact.provider || '2Rays wallet',
      amount: -amount,
      date: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_TX', tx, delta: -total });
    nav.replace('Sending', { contact, amount, wallet, bank });
  };

  const Row = ({ label, value, strong = false }) => (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong ? styles.rowStrong : null]}>{value}</Text>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
          <WIcon name="back" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>Confirm transfer</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.recipient}>
            {wallet ? (
              <ProviderLogo xml={wallet.svg} size={52} radius={16} />
            ) : bank ? (
              <ProviderLogo xml={BANK_LOGOS[bank.svg]} w={92} h={48} radius={13} />
            ) : (
              <USFlag size={52} />
            )}
            <View style={styles.recMid}>
              <Text style={styles.recName}>{contact.name}</Text>
              <Text style={styles.recSub}>
                {wallet
                  ? `${fmtGmPhone(contact.phone)} · The Gambia`
                  : bank
                    ? `Account ${contact.phone} · The Gambia`
                    : `+1 ${fmtNational(contact.phone)} · ${contact.city}`}
              </Text>
              <Text style={styles.recVia}>via {contact.provider || '2Rays wallet'}</Text>
            </View>
          </View>
          <View style={styles.hairline} />
          <Row label="Amount" value={fmtGmd(amount)} strong />
          <Row label="Fee" value={fmtGmd(FEE_GMD)} />
          <View style={styles.hairline} />
          <Row label="Total" value={fmtGmd(total)} strong />
          <Row label="They receive" value={toGambia ? `${fmtGmd(amount)} dalasi` : `≈ ${fmtUsd(gmdToUsd(amount))}`} />
          <Row label="Arrives" value="Instantly" />
        </View>

        <Text style={styles.note}>2Rays is a demo app — no real money moves.</Text>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton label={`Send ${fmtGmd(total)}`} onPress={send} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  scroll: { padding: 20 },
  card: {
    backgroundColor: colors.bg,
    borderRadius: 24,
    padding: 18,
  },
  recipient: { flexDirection: 'row', alignItems: 'center' },
  recMid: { marginLeft: 14, flex: 1 },
  recName: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  recSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 2 },
  recVia: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.cyanText, marginTop: 2 },
  hairline: { height: 1, backgroundColor: colors.hairline, marginVertical: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 14.5, color: colors.grayBlue },
  rowValue: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.ink },
  rowStrong: { fontSize: 17, color: colors.blue },
  note: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.grayBlue, textAlign: 'center', marginTop: 14 },
  footer: { padding: 24 },
});
