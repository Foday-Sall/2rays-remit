import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import WIcon from '../components/Icon';
import ProviderLogo from '../components/ProviderLogo';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts, FEE_GMD } from '../theme';
import { fmtUsd, fmtGmd, fmtGmPhone } from '../lib/format';
import { BANK_LOGOS } from '../lib/providers';
import useExchangeRate from '../lib/useExchangeRate';

const GMD_CHIPS = [500, 1000, 2500, 5000];
const USD_CHIPS = [10, 25, 50, 100];

export default function Amount() {
  const nav = useNavigation();
  const route = useRoute();
  const wallet = route.params?.wallet || null;
  const bank = route.params?.bank || null;
  const contact = route.params?.contact || { name: 'New recipient', phone: '' };
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('GMD');
  const { rate, updatedAt, source } = useExchangeRate();
  const numeric = Number(amount);
  const amountGmd = currency === 'USD' ? numeric * rate : numeric;
  const amountUsd = rate > 0 ? amountGmd / rate : 0;
  const valid = Number.isFinite(amountGmd) && amountGmd > 0 && amountGmd <= 250000;
  const payoutName = wallet?.name || bank?.name || contact.provider || '2Rays wallet';

  const recipientSub = wallet
    ? `${fmtGmPhone(contact.phone)} · ${wallet.name}`
    : bank
      ? `Account ${contact.accountNumber || contact.phone} · ${bank.name}`
      : contact.phone;

  const continueToConfirm = () => {
    if (!valid) return;
    nav.navigate('ConfirmSend', {
      contact: { ...contact, provider: payoutName },
      amount: amountGmd,
      amountUsd,
      currency,
      rate,
      wallet,
      bank,
    });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Page edges={['top', 'bottom']} bg={colors.white}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
            <WIcon name="back" size={22} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Transfer amount</Text>
        </View>
        <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.recipient}>
            {wallet ? <ProviderLogo xml={wallet.svg} size={46} radius={15} />
              : bank ? <ProviderLogo xml={BANK_LOGOS[bank.svg]} size={46} radius={15} />
                : <View style={styles.personAvatar}><WIcon name="person" size={22} color={colors.blue} /></View>}
            <View style={styles.recMid}>
              <Text style={styles.recipientLabel}>Recipient</Text>
              <Text style={styles.recName}>{contact.name}</Text>
              <Text style={styles.recSub} numberOfLines={1}>{recipientSub}</Text>
            </View>
          </View>

          <Text style={styles.section}>How much would you like to send?</Text>
          <View style={styles.currencySwitch} accessibilityRole="radiogroup" accessibilityLabel="Amount currency">
            {['GMD', 'USD'].map((item) => (
              <Pressable
                key={item}
                style={[styles.currencyButton, currency === item ? styles.currencyActive : null]}
                onPress={() => { setCurrency(item); setAmount(''); }}
                accessibilityRole="radio"
                accessibilityLabel={item === 'GMD' ? 'Enter amount in dalasi' : 'Enter amount in US dollars'}
                accessibilityState={{ selected: currency === item }}
              >
                <Text style={[styles.currencyText, currency === item ? styles.currencyTextActive : null]}>{item === 'GMD' ? 'Dalasi (GMD)' : 'US dollars (USD)'}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.amountWrap}>
            <Text style={styles.symbol}>{currency === 'USD' ? '$' : 'D'}</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={(value) => setAmount(value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 10))}
              placeholder="0.00"
              placeholderTextColor="#C9D6EE"
              keyboardType="decimal-pad"
              autoFocus
              accessibilityLabel={`Amount in ${currency === 'USD' ? 'US dollars' : 'Gambian dalasi'}`}
            />
          </View>

          <View style={styles.chips}>
            {(currency === 'USD' ? USD_CHIPS : GMD_CHIPS).map((value) => (
              <Pressable
                key={value}
                style={({ pressed }) => [styles.chip, amount === String(value) ? styles.chipActive : null, pressed ? styles.pressed : null]}
                onPress={() => setAmount(String(value))}
                accessibilityRole="button"
                accessibilityLabel={currency === 'USD' ? `${value} US dollars` : `${value} dalasi`}
              >
                <Text style={[styles.chipText, amount === String(value) ? styles.chipTextActive : null]}>
                  {currency === 'USD' ? `$${value}` : `D ${value.toLocaleString('en-US')}`}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.quoteCard}>
            <View style={styles.quoteRow}>
              <Text style={styles.quoteLabel}>Exchange rate</Text>
              <Text style={styles.quoteValue}>1 USD = D {rate.toFixed(2)}</Text>
            </View>
            <View style={styles.quoteRow}>
              <Text style={styles.quoteLabel}>Estimated payout</Text>
              <Text style={styles.payoutValue}>{valid ? fmtGmd(amountGmd) : '—'}</Text>
            </View>
            <View style={styles.quoteRow}>
              <Text style={styles.quoteLabel}>Transfer fee</Text>
              <Text style={styles.quoteValue}>{fmtGmd(FEE_GMD)}</Text>
            </View>
            <Text style={styles.rateNote}>{source === 'current' && updatedAt ? `Reference quote updated ${updatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : 'Indicative reference rate; final payout may differ.'}</Text>
          </View>
        </ScrollView></FadeIn>

        <View style={styles.footer}>
          <PrimaryButton
            label={valid ? `Continue · ${fmtUsd(amountUsd)}` : 'Continue'}
            disabled={!valid}
            onPress={continueToConfirm}
          />
        </View>
      </Page>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 6 },
  back: { width: 46, height: 48, alignItems: 'flex-start', justifyContent: 'center' },
  title: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 },
  recipient: { minHeight: 72, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderRadius: 18, padding: 12, marginBottom: 24 },
  personAvatar: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.periwinkle, alignItems: 'center', justifyContent: 'center' },
  recMid: { marginLeft: 12, flex: 1 },
  recipientLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.grayBlue },
  recName: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 2 },
  recSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.grayBlue, marginTop: 1 },
  section: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink, marginBottom: 12 },
  currencySwitch: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: 14, padding: 4 },
  currencyButton: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  currencyActive: { backgroundColor: colors.white, elevation: 2, shadowColor: '#19326C', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  currencyText: { fontFamily: fonts.bold, fontSize: 13, color: colors.grayBlue },
  currencyTextActive: { color: colors.blue },
  amountWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 26, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  symbol: { fontFamily: fonts.bold, fontSize: 29, color: colors.grayBlue, marginRight: 9 },
  amountInput: { fontFamily: fonts.black, fontSize: 48, color: colors.ink, minWidth: 170, textAlign: 'center', paddingVertical: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 16 },
  chip: { borderWidth: 1, borderColor: colors.hairline, borderRadius: 20, paddingHorizontal: 14, minHeight: 40, alignItems: 'center', justifyContent: 'center', margin: 5, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  pressed: { opacity: 0.75 },
  chipText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  chipTextActive: { color: '#FFFFFF' },
  quoteCard: { backgroundColor: colors.bg, borderRadius: 18, padding: 15, marginTop: 15 },
  quoteRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
  quoteLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue },
  quoteValue: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  payoutValue: { fontFamily: fonts.black, fontSize: 17, color: colors.blue },
  rateNote: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 16, color: colors.grayBlue, marginTop: 6 },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, borderTopWidth: 1, borderTopColor: colors.hairline },
});
