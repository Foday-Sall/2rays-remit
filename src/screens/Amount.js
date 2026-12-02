// Amount entry: big dalasi amount, quick chips, USD equivalent + fee note.
// Recipients can be a US contact, a Gambian mobile wallet (Wave, QMoney,
// Nafa, Afrimoney) or a bank account — the avatar swaps accordingly.
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import { USFlag } from '../components/Flags';
import ProviderLogo from '../components/ProviderLogo';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';
import { fmtUsd, gmdToUsd, fmtNational, fmtGmPhone } from '../lib/format';
import { FEE_GMD, GMD_PER_USD } from '../theme';
import { BANK_LOGOS } from '../lib/providers';

const CHIPS = [500, 1000, 2500, 5000];

export default function Amount() {
  const nav = useNavigation();
  const route = useRoute();
  const wallet = route.params?.wallet || null;
  const bank = route.params?.bank || null;
  const contact =
    route.params?.contact || { name: 'New recipient', phone: '', city: 'United States', provider: '2Rays wallet' };
  const [amount, setAmount] = useState('');

  const num = parseFloat(amount || '0') || 0;
  const valid = num > 0 && num <= 250000;
  const toGambia = !!(wallet || bank);

  const recipientSub = wallet
    ? `${fmtGmPhone(contact.phone)} · The Gambia`
    : bank
      ? `Account ${contact.phone} · The Gambia`
      : contact.phone
        ? `+1 ${fmtNational(contact.phone)} · ${contact.city}`
        : contact.city;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
            <WIcon name="back" size={24} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Amount</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* recipient card */}
          <View style={styles.recipient}>
            {wallet ? (
              <ProviderLogo xml={wallet.svg} size={48} radius={15} />
            ) : bank ? (
              <ProviderLogo xml={BANK_LOGOS[bank.svg]} w={84} h={44} radius={12} />
            ) : (
              <USFlag size={48} />
            )}
            <View style={styles.recMid}>
              <Text style={styles.recName}>{contact.name}</Text>
              <Text style={styles.recSub}>{recipientSub}</Text>
            </View>
          </View>

          {/* big amount */}
          <View style={styles.amountWrap}>
            <Text style={styles.dSymbol}>D</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, '').slice(0, 9))}
              placeholder="0"
              placeholderTextColor="#C9D6EE"
              keyboardType="decimal-pad"
              autoFocus
              accessibilityLabel="Amount in dalasi"
            />
          </View>

          <View style={styles.chips}>
            {CHIPS.map((c) => (
              <Pressable
                key={c}
                style={({ pressed }) => [
                  styles.chip,
                  String(c) === amount ? styles.chipActive : null,
                  pressed ? styles.chipPressed : null,
                ]}
                android_ripple={{ color: '#DCE7FA', borderless: false }}
                onPress={() => setAmount(String(c))}
                accessibilityRole="button"
                accessibilityLabel={`D ${c} dalasi`}
              >
                <Text style={[styles.chipText, String(c) === amount ? styles.chipTextActive : null]}>
                  D {c.toLocaleString('en-US')}
                </Text>
              </Pressable>
            ))}
          </View>

          {num > 0 ? (
            <Text style={styles.usd}>
              {toGambia
                ? `Delivered in dalasi · fee D ${FEE_GMD}`
                : `≈ ${fmtUsd(gmdToUsd(num))} at ${GMD_PER_USD} GMD/USD · fee D ${FEE_GMD}`}
            </Text>
          ) : (
            <Text style={styles.usd}>Enter an amount in dalasi</Text>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label="Continue"
            disabled={!valid}
            onPress={() => nav.navigate('ConfirmSend', { contact, amount: num, wallet, bank })}
          />
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  scroll: { paddingHorizontal: 24, paddingTop: 26 },
  recipient: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 18,
    padding: 14,
  },
  recMid: { marginLeft: 14, flex: 1 },
  recName: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  recSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 2 },
  amountWrap: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', marginTop: 42 },
  dSymbol: { fontFamily: fonts.bold, fontSize: 30, color: colors.grayBlue, marginRight: 8 },
  amountInput: { fontFamily: fonts.black, fontSize: 52, color: colors.ink, minWidth: 140, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 24 },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.blue,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    margin: 8,
    overflow: 'hidden',
  },
  chipActive: { backgroundColor: colors.blue },
  chipPressed: { opacity: 0.75 },
  chipText: { fontFamily: fonts.bold, fontSize: 14, color: colors.blue },
  chipTextActive: { color: '#FFFFFF' },
  usd: { fontFamily: fonts.regular, fontSize: 13.5, color: colors.grayBlue, textAlign: 'center', marginTop: 18 },
  footer: { padding: 24 },
});
