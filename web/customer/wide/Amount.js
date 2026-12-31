import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import BrandCard from '../../../src/components/brand/BrandCard';
import RollingNumber from '../../../src/components/ui/RollingNumber';
import PrimaryButton from '../../../src/components/ui/PrimaryButton';
import { PressScale } from '../../../src/components/ui/Motion';
import useAmount from '../../../src/screens/send/useAmount';
import { fmtGmd, fmtUsd } from '../../../src/utils/money';
import { getsLabel } from '../../../src/utils/recipients';
import { colors, fonts } from '../../../src/theme';
import { WidePage, Columns, Card, useWide } from './parts';
import Recipient from './Recipient';
import Lines from './Lines';

export default function Amount() {
  const { roomy, column } = useWide();
  const { contact, wallet, bank, amount, setAmount, quote, pricing, chips, hint, warn, rateNote, sub, canReview, review } = useAmount();
  const [tooMuch, setTooMuch] = useState(false);

  const type = (text) => {
    const next = text.replace(/[$,\s]/g, '').replace(/^\./, '0.').replace(/^0+(?=\d)/, '');
    if (!/^\d*(\.\d{0,2})?$/.test(next)) return;
    const over = Number(next) > pricing?.maxUsd;
    setTooMuch(over);
    if (!over) setAmount(next);
  };
  const usual = quote ? 'Type any amount' : hint;

  return (
    <WidePage title="How much?" step={3}>
      <Columns>
        <Card style={styles.typing}>
          <Text style={styles.label}>You send</Text>
          <TextInput
            autoFocus
            style={[styles.amount, { fontSize: roomy ? 92 : 64, lineHeight: roomy ? 110 : 78 }]}
            value={amount ? `$${amount}` : ''}
            onChangeText={type}
            onSubmitEditing={() => canReview && review()}
            placeholder="$0"
            placeholderTextColor={colors.disabled}
            inputMode="decimal"
            accessibilityLabel="Amount in US dollars"
          />
          <View style={styles.chips} accessibilityRole="radiogroup">
            {chips.map((value) => {
              const on = amount === String(value);
              return (
                <PressScale key={value} style={[styles.chip, !roomy && styles.chipSmall, on && styles.chipOn]} onPress={() => type(String(value))} accessibilityLabel={`${value} US dollars`} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}>
                  <Text style={[styles.chipText, on && { color: colors.white }]}>${value}</Text>
                </PressScale>
              );
            })}
          </View>
          <Text style={[styles.hint, (warn || tooMuch) && styles.warn]} accessibilityLiveRegion="polite">{tooMuch ? `You can send up to ${fmtUsd(pricing.maxUsd)}` : usual}</Text>
        </Card>
        <View style={styles.side}>
          <Recipient wallet={wallet} bank={bank} name={contact.name} sub={sub} />
          <BrandCard style={{ padding: 22 }}>
            <Text style={styles.gets}>{getsLabel(contact.name)}</Text>
            <RollingNumber text={fmtGmd(quote ? quote.receiveGmd : 0)} size={roomy ? 42 : 34} maxWidth={column - 48} color={colors.white} />
            <Text style={styles.rate}>{rateNote}</Text>
          </BrandCard>
          <Lines rows={[['You send', fmtUsd(quote?.sendUsd || 0)], ['Fee', fmtUsd(quote?.feeUsd || 0)]]} total={fmtUsd(quote?.totalUsd || 0)} />
          <PrimaryButton label={quote ? 'Review and pay' : 'Enter an amount'} disabled={!canReview} onPress={review} />
        </View>
      </Columns>
    </WidePage>
  );
}

const styles = StyleSheet.create({
  typing: { minHeight: 460, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.regular, fontSize: 18, color: colors.gray },
  amount: { width: '100%', textAlign: 'center', fontFamily: fonts.black, color: colors.ink, caretColor: colors.cyan, outlineStyle: 'none', marginVertical: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: { minHeight: 48, borderRadius: 24, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fieldBg },
  chipSmall: { paddingHorizontal: 13 },
  chipOn: { backgroundColor: colors.blue },
  chipText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 15, color: colors.gray, marginTop: 24, textAlign: 'center' },
  warn: { fontFamily: fonts.bold, color: colors.brandRed },
  side: { gap: 18 },
  gets: { fontFamily: fonts.regular, fontSize: 16, color: colors.white },
  rate: { fontFamily: fonts.regular, fontSize: 14, color: 'rgba(255,255,255,0.9)', marginTop: 4 },
});
