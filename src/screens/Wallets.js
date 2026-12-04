import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn } from '../components/Motion';
import { SvgXml } from 'react-native-svg';
import WIcon from '../components/Icon';
import ProviderLogo from '../components/ProviderLogo';
import PrimaryButton from '../components/PrimaryButton';
import bankIcon from '../lib/custom/bankIcon';
import { colors, fonts } from '../theme';
import { WALLETS, BANK_LOGOS } from '../lib/providers';
import { BANKS } from '../lib/contacts';
import { maskGmPhone } from '../lib/format';
import { isGambianPhone, phoneDigits } from '../lib/phone';

export default function Wallets() {
  const nav = useNavigation();
  const route = useRoute();
  const contact = route.params?.contact || { name: 'New recipient', phone: '' };
  const [method, setMethod] = useState('');
  const [bankId, setBankId] = useState('');
  const [localNumber, setLocalNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const wallet = WALLETS.find((item) => item.id === method) || null;
  const bank = BANKS.find((item) => item.id === bankId) || null;

  useEffect(() => {
    if (!isGambianPhone(contact.phone)) {
      setLocalNumber('');
      return;
    }
    const digits = phoneDigits(contact.phone);
    setLocalNumber(digits.length === 7 ? digits : digits.slice(3));
  }, [contact.id, contact.phone]);

  const canContinue = wallet
    ? localNumber.replace(/\D/g, '').length === 7
    : method === 'bank' && bank && accountNumber.trim().length >= 4;

  const continueToAmount = () => {
    if (!canContinue) return;
    const recipient = wallet
      ? { ...contact, phone: `+220${localNumber.replace(/\D/g, '')}`, provider: wallet.name, country: 'The Gambia' }
      : { ...contact, phone: accountNumber.trim(), provider: bank.name, country: 'The Gambia', accountNumber: accountNumber.trim() };
    nav.navigate('Amount', { contact: recipient, wallet, bank });
  };

  const chooseMethod = (key) => {
    setMethod((current) => current === key ? '' : key);
    if (key !== 'bank') setBankId('');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Page edges={['top', 'bottom']} bg={colors.white}>
        <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
              <WIcon name="back" size={22} color={colors.ink} />
            </Pressable>
            <Text style={styles.title}>How should they receive it?</Text>
          </View>
          <View style={styles.stepRow}>
            <Text style={styles.step}>STEP 2 OF 3</Text>
            <View style={styles.stepTrack}><View style={styles.stepFill} /></View>
          </View>

          <View style={styles.recipient}>
            <View style={styles.recipientAvatar}><WIcon name="person" size={22} color={colors.blue} /></View>
            <View style={styles.recipientInfo}>
              <Text style={styles.recipientLabel}>Sending to</Text>
              <Text style={styles.recipientName} numberOfLines={1}>{contact.name}</Text>
            </View>
            <WIcon name="checkcircle" size={22} color={colors.positive} />
          </View>

          <Text style={styles.section}>Mobile money</Text>
          <View style={styles.grid}>
            {WALLETS.map((item) => {
              const active = method === item.id;
              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [styles.methodCard, active ? styles.activeCard : null, pressed ? styles.pressed : null]}
                  onPress={() => chooseMethod(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pay out with ${item.name}`}
                  accessibilityState={{ selected: active }}
                >
                  <ProviderLogo xml={item.svg} size={44} radius={16} />
                  <View style={styles.methodText}>
                    <Text style={styles.methodName}>{item.name}</Text>
                    <Text style={styles.methodSub} numberOfLines={1}>Mobile wallet</Text>
                  </View>
                  <WIcon name={active ? 'checkcircle' : 'chevron'} size={19} color={active ? colors.blue : colors.grayBlue} />
                </Pressable>
              );
            })}
            <Pressable
              style={({ pressed }) => [styles.methodCard, method === 'bank' ? styles.activeCard : null, pressed ? styles.pressed : null]}
              onPress={() => chooseMethod('bank')}
              accessibilityRole="button"
              accessibilityLabel="Pay out to a bank account"
              accessibilityState={{ selected: method === 'bank' }}
            >
              <SvgXml xml={bankIcon} width={44} height={44} />
              <View style={styles.methodText}>
                <Text style={styles.methodName}>Bank</Text>
                <Text style={styles.methodSub} numberOfLines={1}>Bank account</Text>
              </View>
              <WIcon name={method === 'bank' ? 'checkcircle' : 'chevron'} size={19} color={method === 'bank' ? colors.blue : colors.grayBlue} />
            </Pressable>
          </View>

          {wallet ? (
            <View style={styles.destination}>
              <Text style={styles.section}>Recipient's {wallet.name} number</Text>
              <Text style={styles.helper}>Enter a Gambian mobile number to receive the transfer.</Text>
              <View style={styles.numberRow}>
                <Text style={styles.dialCode}>+220</Text>
                <TextInput
                  style={styles.numberInput}
                  value={maskGmPhone(localNumber)}
                  onChangeText={(value) => setLocalNumber(value.replace(/\D/g, '').slice(0, 7))}
                  placeholder="76 555 013"
                  placeholderTextColor="#A0ACC0"
                  keyboardType="phone-pad"
                  maxLength={11}
                  accessibilityLabel={`${wallet.name} recipient phone number`}
                />
              </View>
            </View>
          ) : method === 'bank' ? (
            <View style={styles.destination}>
              <Text style={styles.section}>Choose a Gambian bank</Text>
              <View style={styles.bankList}>
                {BANKS.map((item) => {
                  const active = bankId === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      style={({ pressed }) => [styles.bankCard, active ? styles.activeBank : null, pressed ? styles.pressed : null]}
                      onPress={() => setBankId(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${item.name}`}
                      accessibilityState={{ selected: active }}
                    >
                      <ProviderLogo xml={BANK_LOGOS[item.svg]} size={40} radius={13} />
                      <Text style={styles.bankName}>{item.name}</Text>
                      {active ? <WIcon name="checkcircle" size={18} color={colors.blue} /> : null}
                    </Pressable>
                  );
                })}
              </View>
              {bank ? (
                <>
                  <Text style={[styles.section, styles.accountTitle]}>{bank.name} account number</Text>
                  <TextInput
                    style={styles.accountInput}
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                    placeholder="Enter account number"
                    placeholderTextColor="#A0ACC0"
                    keyboardType="number-pad"
                    accessibilityLabel={`${bank.name} bank account number`}
                  />
                </>
              ) : null}
            </View>
          ) : null}
          <Text style={styles.note}>Transfers are estimates in this demo. No real money moves.</Text>
        </ScrollView></FadeIn>
        <View style={styles.footer}>
          <PrimaryButton label="Continue to amount" disabled={!canContinue} onPress={continueToAmount} />
        </View>
      </Page>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.white },
  scroll: { paddingHorizontal: 20, paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  back: { width: 46, height: 48, alignItems: 'flex-start', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.black, fontSize: 21, color: colors.ink },
  stepRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5, marginBottom: 19 },
  step: { fontFamily: fonts.bold, fontSize: 11, color: colors.blue, letterSpacing: 0.8, marginRight: 12 },
  stepTrack: { flex: 1, height: 4, borderRadius: 4, backgroundColor: colors.hairline, overflow: 'hidden' },
  stepFill: { width: '66%', height: '100%', backgroundColor: colors.blue, borderRadius: 4 },
  recipient: { flexDirection: 'row', alignItems: 'center', minHeight: 70, borderRadius: 18, backgroundColor: colors.bg, paddingHorizontal: 14, marginBottom: 22 },
  recipientAvatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.periwinkle, alignItems: 'center', justifyContent: 'center' },
  recipientInfo: { flex: 1, marginLeft: 12 },
  recipientLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.grayBlue },
  recipientName: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 2 },
  section: { fontFamily: fonts.black, fontSize: 17, color: colors.ink, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  methodCard: { width: '48.5%', minHeight: 74, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.hairline, borderRadius: 19, paddingHorizontal: 9, elevation: 1, shadowColor: '#16316D', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  activeCard: { backgroundColor: '#F3F6FF', borderColor: colors.blue, borderWidth: 1.5 },
  pressed: { opacity: 0.75 },
  methodText: { flex: 1, marginLeft: 8, marginRight: 3 },
  methodName: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  methodSub: { fontFamily: fonts.regular, fontSize: 11, color: colors.grayBlue, marginTop: 2 },
  destination: { marginTop: 22 },
  helper: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: -5, marginBottom: 10 },
  numberRow: { height: 54, borderRadius: 16, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.bg, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  dialCode: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginRight: 13 },
  numberInput: { flex: 1, fontFamily: fonts.bold, fontSize: 17, color: colors.ink, paddingVertical: 0 },
  bankList: { gap: 8 },
  bankCard: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 10, backgroundColor: colors.white },
  activeBank: { borderColor: colors.blue, backgroundColor: '#F3F6FF' },
  bankName: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  accountTitle: { marginTop: 18 },
  accountInput: { minHeight: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.bg, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  note: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.grayBlue, marginTop: 22, textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.hairline },
});
