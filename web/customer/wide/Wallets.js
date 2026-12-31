import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import WIcon from '../../../src/components/ui/Icon';
import ProviderLogo from '../../../src/components/brand/ProviderLogo';
import ContactAvatar from '../../../src/components/transactions/ContactAvatar';
import PrimaryButton from '../../../src/components/ui/PrimaryButton';
import { PressScale } from '../../../src/components/ui/Motion';
import bankIcon from '../../../src/icons/banks/bankAccount';
import useWallets from '../../../src/screens/send/useWallets';
import { WALLETS } from '../../../src/utils/providers';
import { maskGmPhone } from '../../../src/utils/phoneFormat';
import { NUMBER_RULE } from '../../../src/utils/phone';
import { colors, fonts } from '../../../src/theme';
import { WidePage, useWide } from './parts';

const WAYS = [...WALLETS, { id: 'bank', name: 'Bank account', note: 'Type the account number', svg: bankIcon }];

export default function Wallets() {
  const { laptop } = useWide();
  const { contact, method, wallet, numberOk, numberBad, localNumber, setLocalNumber, accountNumber, setAccountNumber, canContinue, continueToAmount, chooseMethod } = useWallets();
  const next = () => canContinue && continueToAmount();
  return (
    <WidePage title="How do they get it?" step={2}>
      <View style={styles.person}>
        <ContactAvatar name={contact.name} gambian size={46} />
        <View>
          <Text style={styles.small}>Sending to</Text>
          <Text style={styles.name}>{contact.name}</Text>
        </View>
      </View>
      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Choose how they get it">
        {WAYS.map((way) => {
          const on = method === way.id;
          return (
            <PressScale key={way.id} style={[styles.way, { width: laptop ? 'calc((100% - 32px) / 3)' : 'calc((100% - 16px) / 2)' }, on && styles.wayOn]} onPress={() => chooseMethod(way.id)} accessibilityLabel={way.name} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}>
              <ProviderLogo xml={way.svg} size={56} radius={17} fit={!!way.fit} />
              <Text style={styles.wayName}>{way.name}</Text>
              <Text style={styles.small}>{way.note}</Text>
              <View style={[styles.radio, on && styles.radioOn]}>{on ? <Text style={styles.tick}>✓</Text> : null}</View>
            </PressScale>
          );
        })}
      </View>
      <View style={styles.end}>
        <View style={styles.grow}>
          {wallet ? (
            <>
              <Text style={styles.label}>{wallet.name} number</Text>
              <View style={[styles.field, numberOk && { borderColor: colors.positive }]}>
                <Text style={styles.code}>GM +220</Text>
                <TextInput style={styles.input} value={maskGmPhone(localNumber)} onChangeText={setLocalNumber} onSubmitEditing={next} placeholder="871 234 567" placeholderTextColor={colors.grayBlue} inputMode="tel" maxLength={11} accessibilityLabel={`${wallet.name} recipient phone number`} />
                {numberOk ? <WIcon name="checkcircle" size={22} color={colors.positive} /> : null}
              </View>
              {numberBad ? <Text style={styles.bad}>{NUMBER_RULE}</Text> : null}
            </>
          ) : method === 'bank' ? (
            <>
              <Text style={styles.label}>Account number</Text>
              <View style={styles.field}>
                <TextInput autoFocus style={styles.input} value={accountNumber} onChangeText={setAccountNumber} onSubmitEditing={next} placeholder="Enter account number" placeholderTextColor={colors.grayBlue} inputMode="numeric" accessibilityLabel="Bank account number" />
              </View>
            </>
          ) : null}
        </View>
        <PrimaryButton style={{ width: laptop ? 330 : 280 }} label={wallet && numberOk ? `Continue with ${wallet.name}` : 'Continue to amount'} disabled={!canContinue} onPress={continueToAmount} />
      </View>
    </WidePage>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.bg, borderRadius: 20, padding: 14, marginBottom: 18 },
  small: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  way: { borderWidth: 2, borderColor: colors.hairline, borderRadius: 22, padding: 20, backgroundColor: colors.white },
  wayOn: { borderColor: colors.blue, backgroundColor: colors.bg },
  wayName: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, marginTop: 14, marginBottom: 3 },
  radio: { position: 'absolute', top: 20, right: 20, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  tick: { fontFamily: fonts.bold, fontSize: 13, color: colors.white, marginTop: -1 },
  end: { flexDirection: 'row', alignItems: 'flex-end', gap: 24, marginTop: 24 },
  grow: { flex: 1, minHeight: 88, maxWidth: 420, marginRight: 'auto' },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginBottom: 8 },
  field: { height: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, paddingHorizontal: 16 },
  code: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  input: { flex: 1, minWidth: 0, height: '100%', fontFamily: fonts.bold, fontSize: 17, color: colors.ink, outlineStyle: 'none' },
  bad: { fontFamily: fonts.bold, fontSize: 13, color: colors.brandRed, marginTop: 8 },
});
