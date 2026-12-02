// Send to wallet or bank — the money-sending options hub for The Gambia:
// official wallet logos (Wave, QMoney, Nafa, Afrimoney) as the primary
// payout methods, plus bank-account delivery. Picking a wallet reveals the
// recipient's Gambian number field; leaving it empty uses the demo number.
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import ProviderLogo from '../components/ProviderLogo';
import PrimaryButton from '../components/PrimaryButton';
import { colors, fonts } from '../theme';
import { WALLETS, BANK_LOGOS, DEMO_GM_NUMBER } from '../lib/providers';
import { BANKS } from '../lib/contacts';
import { maskGmPhone } from '../lib/format';

export default function Wallets() {
  const nav = useNavigation();
  const route = useRoute();
  const [selectedId, setSelectedId] = useState(route.params?.wallet || null);
  const [number, setNumber] = useState('');
  const selected = WALLETS.find((w) => w.id === selectedId) || null;

  const sendToWallet = () => {
    const digits = number.replace(/\D/g, '') || DEMO_GM_NUMBER;
    nav.navigate('Amount', {
      wallet: selected,
      contact: {
        name: `${selected.name} wallet`,
        phone: '+220' + digits,
        city: 'The Gambia',
        provider: selected.name,
      },
    });
  };

  const sendToBank = (bank) => {
    nav.navigate('Amount', {
      bank,
      contact: {
        name: `${bank.name} account`,
        phone: '+220 ····4521',
        city: 'The Gambia',
        provider: bank.name,
      },
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={styles.header}>
            <Pressable style={styles.back} onPress={() => nav.goBack()} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityLabel="Back">
              <WIcon name="back" size={24} color={colors.ink} />
            </Pressable>
            <Text style={styles.title}>Send to wallet</Text>
          </View>
          <Text style={styles.sub}>Deliver dalasi instantly to mobile wallets{"\n"}and bank accounts across The Gambia.</Text>

          <Text style={styles.section}>Mobile wallets</Text>
          {WALLETS.map((w) => {
            const active = w.id === selectedId;
            return (
              <Pressable
                key={w.id}
                style={({ pressed }) => [styles.card, active ? styles.cardActive : null, pressed && !active ? styles.cardPressed : null]}
                android_ripple={{ color: '#E4EDFB', borderless: false }}
                onPress={() => setSelectedId(active ? null : w.id)}
                accessibilityRole="button"
                accessibilityLabel={`Send to a ${w.name} wallet`}
                accessibilityState={{ selected: active }}
              >
                <ProviderLogo xml={w.svg} size={52} />
                <View style={styles.mid}>
                  <Text style={styles.cardTitle}>{w.name}</Text>
                  <Text style={styles.cardSub}>{w.note}</Text>
                </View>
                <WIcon name={active ? 'checkcircle' : 'chevron'} size={22} color={active ? colors.blue : colors.grayBlue} />
              </Pressable>
            );
          })}

          <Text style={styles.section}>Bank accounts</Text>
          {BANKS.map((b) => (
            <Pressable
              key={b.id}
              style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
              android_ripple={{ color: '#E4EDFB', borderless: false }}
              onPress={() => sendToBank(b)}
              accessibilityRole="button"
              accessibilityLabel={`Send to a ${b.name} account`}
            >
              <ProviderLogo xml={BANK_LOGOS[b.svg]} w={84} h={44} />
              <View style={styles.mid}>
                <Text style={styles.cardTitle}>{b.name}</Text>
                <Text style={styles.cardSub}>Deposit to their bank account</Text>
              </View>
              <WIcon name="chevron" size={22} color={colors.grayBlue} />
            </Pressable>
          ))}
        </ScrollView>

        {selected ? (
          <View style={styles.footer}>
            <Text style={styles.numberLabel}>Recipient's {selected.name} number</Text>
            <View style={styles.numberRow}>
              <Text style={styles.dialCode}>+220</Text>
              <TextInput
                style={styles.numberInput}
                placeholder="76 555 013"
                placeholderTextColor="#B9C6DC"
                value={number}
                onChangeText={(t) => setNumber(maskGmPhone(t.replace(/\D/g, '')))}
                keyboardType="phone-pad"
                maxLength={11}
                accessibilityLabel={`Recipient's ${selected.name} number in The Gambia`}
              />
            </View>
            <Text style={styles.demoHint}>Demo — leave empty to send to {maskGmPhone(DEMO_GM_NUMBER)}</Text>
            <PrimaryButton style={styles.continue} label="Continue" onPress={sendToWallet} />
          </View>
        ) : null}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 12 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, lineHeight: 20, marginBottom: 8 },
  section: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 24, marginBottom: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: 16,
    marginBottom: 12,
    minHeight: 84,
  },
  cardActive: { backgroundColor: '#F0F6FF', borderColor: colors.blue },
  cardPressed: { opacity: 0.8 },
  mid: { flex: 1, marginLeft: 14, marginRight: 8 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  cardSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 3 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    backgroundColor: colors.white,
  },
  numberLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginBottom: 8 },
  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.cyan,
    paddingHorizontal: 14,
    height: 52,
  },
  dialCode: { fontFamily: fonts.bold, fontSize: 16, color: colors.grayBlue, marginRight: 10 },
  numberInput: { flex: 1, fontFamily: fonts.bold, fontSize: 17, color: colors.ink, paddingVertical: 0 },
  demoHint: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.grayBlue, marginTop: 8 },
  continue: { marginTop: 14 },
});
