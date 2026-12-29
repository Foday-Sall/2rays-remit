import React, { useEffect, useState } from 'react';
import SendHeader from '../../components/send/SendHeader';
import { hasRealName } from '../../utils/recipients';
import ContactAvatar from '../../components/transactions/ContactAvatar';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn, PressScale, useResponsive } from '../../components/ui/Motion';
import { SvgXml } from 'react-native-svg';
import WIcon from '../../components/ui/Icon';
import ProviderLogo from '../../components/brand/ProviderLogo';
import PrimaryButton from '../../components/ui/PrimaryButton';
import bankIcon from '../../icons/bankIcon';
import { colors, fonts } from '../../theme';
import { WALLETS, BANK_LOGOS, ANY_BANK } from '../../utils/providers';
import { BANKS } from '../../utils/contacts';
import { tap } from '../../utils/haptics';
import { maskGmPhone } from '../../utils/format';
import { gambianLocalNumber, isValidGambianLocal, NUMBER_RULE } from '../../utils/phone';
import { API_URL } from '../../services/config';

export default function Wallets() {
  const nav = useNavigation();
  const { isTablet, ui } = useResponsive();
  const k = isTablet ? ui : 1;
  const route = useRoute();
  const contact = route.params?.contact || { name: 'New recipient', phone: '' };
  const [method, setMethod] = useState('');
  const [bankId, setBankId] = useState('');
  const [localNumber, setLocalNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const wallet = WALLETS.find((item) => item.id === method) || null;
  // on the web a bank send asks for the account number only
  const anyBank = Platform.OS === 'web';
  const bank = anyBank ? (method === 'bank' ? ANY_BANK : null) : BANKS.find((item) => item.id === bankId) || null;
  const numberOk = Boolean(wallet) && isValidGambianLocal(localNumber);

  useEffect(() => {
    setLocalNumber(gambianLocalNumber(contact.phone));
  }, [contact.id, contact.phone]);

  const canContinue = wallet
    ? isValidGambianLocal(localNumber)
    : method === 'bank' && bank && /^\d{6,20}$/.test(accountNumber.trim());

  const continueToAmount = () => {
    if (!canContinue) return;
    const recipient = wallet
      ? { ...contact, phone: `+220${localNumber.replace(/\D/g, '')}`, provider: wallet.name, country: 'The Gambia' }
      : { ...contact, phone: accountNumber.trim(), provider: bank.name, country: 'The Gambia', accountNumber: accountNumber.trim() };
    nav.navigate('Amount', { contact: recipient, wallet, bank });
  };

  const chooseMethod = (key) => {
    tap();
    setMethod((current) => current === key ? '' : key);
    if (key !== 'bank') setBankId('');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Page edges={['top', 'bottom']} bg={colors.white}>
        <SendHeader title="How do they get it?" step={2} />
        <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.recipient}>
            <ContactAvatar name={contact.name} gambian size={44} />
            <View style={styles.recipientInfo}>
              <Text style={styles.recipientLabel}>Sending to</Text>
              <Text style={styles.recipientName} numberOfLines={1}>{contact.name}</Text>
            </View>
            <View style={styles.country}><Text style={styles.countryText}>The Gambia</Text></View>
          </View>

          <Text style={styles.section}>Choose how they get it</Text>
          <View style={styles.grid}>
            {WALLETS.map((item, i) => {
              const active = method === item.id;
              return (
                <FadeIn key={item.id} delay={60 + i * 45}><PressScale
                  style={[styles.methodCard, active ? styles.activeCard : null]}
                  onPress={() => chooseMethod(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pay out with ${item.name}`}
                  accessibilityState={{ selected: active }}
                >
                  <ProviderLogo xml={item.svg} size={48 * k} radius={14 * k} fit={!!item.fit} />
                  <View style={styles.methodText}>
                    <Text style={[styles.methodName, { fontSize: 16 * k }]}>{item.name}</Text>
                    <Text style={[styles.methodSub, { fontSize: 13 * k }]} numberOfLines={1}>{item.note}</Text>
                  </View>
                  <View style={[styles.radio, active ? styles.radioOn : null]}>
                    {active ? <Text style={styles.tick}>✓</Text> : null}
                  </View>
                </PressScale></FadeIn>
              );
            })}
            <FadeIn delay={60 + WALLETS.length * 45}><PressScale
              style={[styles.methodCard, method === 'bank' ? styles.activeCard : null]}
              onPress={() => chooseMethod('bank')}
              accessibilityRole="button"
              accessibilityLabel="Pay out to a bank account"
              accessibilityState={{ selected: method === 'bank' }}
            >
              <SvgXml xml={bankIcon} width={48 * k} height={48 * k} />
              <View style={styles.methodText}>
                <Text style={[styles.methodName, { fontSize: 16 * k }]}>Bank account</Text>
                <Text style={[styles.methodSub, { fontSize: 13 * k }]} numberOfLines={1}>Ecobank, Access, Orabank, Mega</Text>
              </View>
              <View style={[styles.radio, method === 'bank' ? styles.radioOn : null]}>
                {method === 'bank' ? <Text style={styles.tick}>✓</Text> : null}
              </View>
            </PressScale></FadeIn>
          </View>

          {wallet ? (
            <View style={styles.destination}>
              <Text style={styles.section}>{wallet.name} number</Text>
              <Text style={styles.helper}>The number {hasRealName(contact.name) ? contact.name.split(' ')[0] : 'this person'} uses for {wallet.name}.</Text>
              <View style={[styles.numberRow, numberOk ? styles.numberOk : null]}>
                <Text style={styles.dialCode}>GM +220</Text>
                <TextInput
                  style={styles.numberInput}
                  value={maskGmPhone(localNumber)}
                  onChangeText={(value) => setLocalNumber(value.replace(/\D/g, '').slice(0, 9))}
                  placeholder="871 234 567"
                  placeholderTextColor={colors.grayBlue}
                  keyboardType="phone-pad"
                  maxLength={11}
                  accessibilityLabel={`${wallet.name} recipient phone number`}
                />
                {numberOk ? <WIcon name="checkcircle" size={22} color={colors.positive} /> : null}
              </View>
              {(localNumber.length >= 9 || (localNumber.length >= 2 && !/^8[37]/.test(localNumber))) && !numberOk ? <Text style={styles.badNumber}>{NUMBER_RULE}</Text> : null}
            </View>
          ) : method === 'bank' ? (
            <View style={styles.destination}>
              {anyBank ? null : <>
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
                      <ProviderLogo xml={BANK_LOGOS[item.svg]} size={40} radius={13} fit />
                      <Text style={styles.bankName}>{item.name}</Text>
                      {active ? <WIcon name="checkcircle" size={18} color={colors.blue} /> : null}
                    </Pressable>
                  );
                })}
              </View>
              </>}
              {bank ? (
                <>
                  <Text style={[styles.section, !anyBank && styles.accountTitle]}>{anyBank ? 'Account number' : `${bank.name} account number`}</Text>
                  <TextInput
                    style={styles.accountInput}
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                    placeholder="Enter account number"
                    placeholderTextColor={colors.grayBlue}
                    keyboardType="number-pad"
                    accessibilityLabel={anyBank ? 'Bank account number' : `${bank.name} bank account number`}
                  />
                </>
              ) : null}
            </View>
          ) : null}
          {API_URL ? null : <Text style={styles.note}>Transfers are estimates in this demo. No real money moves.</Text>}
        </ScrollView></FadeIn>
        <View style={styles.footer}>
          <PrimaryButton label={wallet && numberOk ? `Continue with ${wallet.name}` : 'Continue to amount'} disabled={!canContinue} onPress={continueToAmount} />
        </View>
      </Page>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20 },
  recipient: { flexDirection: 'row', alignItems: 'center', minHeight: 70, borderRadius: 18, backgroundColor: colors.bg, paddingHorizontal: 14, marginBottom: 22 },
  recipientInfo: { flex: 1, marginLeft: 12 },
  recipientLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue },
  recipientName: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginTop: 2 },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginBottom: 10 },
  grid: { gap: 10 },
  methodCard: { width: '100%', minHeight: 76, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.hairline, borderRadius: 20, paddingHorizontal: 14 },
  activeCard: { borderColor: colors.ink, backgroundColor: colors.white, shadowColor: '#0F172A', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  tick: { fontFamily: fonts.bold, fontSize: 13, color: colors.white, marginTop: -1 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  country: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.white },
  countryText: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  badNumber: { fontFamily: fonts.bold, fontSize: 13, color: colors.brandRed, marginTop: 8 },
  numberOk: { borderColor: colors.positive },
  pressed: { opacity: 0.75 },
  methodText: { flex: 1, marginLeft: 14, marginRight: 8 },
  methodName: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  methodSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 2 },
  destination: { marginTop: 22 },
  helper: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: -5, marginBottom: 10 },
  numberRow: { height: 54, borderRadius: 16, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.bg, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  dialCode: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginRight: 13 },
  numberInput: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink, paddingVertical: 0 },
  bankList: { gap: 8 },
  bankCard: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 10, backgroundColor: colors.white },
  activeBank: { borderColor: colors.blue, backgroundColor: '#F3F6FF' },
  bankName: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  accountTitle: { marginTop: 18 },
  accountInput: { minHeight: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.bg, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.grayBlue, marginTop: 22, textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.hairline },
});
