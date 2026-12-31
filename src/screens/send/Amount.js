import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SendHeader from '../../components/send/SendHeader';
import AmountDisplay from '../../components/send/AmountDisplay';
import BrandCard from '../../components/brand/BrandCard';
import ProviderLogo from '../../components/brand/ProviderLogo';
import RollingNumber from '../../components/ui/RollingNumber';
import PrimaryButton from '../../components/ui/PrimaryButton';
import Keypad from '../../components/ui/Keypad';
import { FadeIn, PressScale } from '../../components/ui/Motion';
import Page from '../../components/ui/Page';
import useResponsive from '../../hooks/useResponsive';
import WIcon from '../../components/ui/Icon';
import { colors, fonts } from '../../theme';
import { fmtGmd } from '../../utils/money';
import { BANK_LOGOS } from '../../utils/providers';
import { getsLabel } from '../../utils/recipients';
import { tap } from '../../utils/haptics';
import useAmount from './useAmount';

export default function Amount() {
  const { isTablet, ui, width, height, isShort } = useResponsive();
  const insets = useSafeAreaInsets();
  const tight = height - insets.top - insets.bottom < 620; // no room for shortcuts next to the keypad
  const { contact, wallet, bank, amount, setAmount, shakes, quote, chips, hint, warn, rateNote, sub, press, canReview, review } = useAmount();
  const k = isTablet ? ui : 1;
  const logo = (isShort ? 34 : 42) * k;

  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      <SendHeader title="How much?" step={3} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <FadeIn style={styles.recipient}>
          {wallet ? <ProviderLogo xml={wallet.svg} size={logo} radius={logo * 0.3} fit={!!wallet.fit} />
            : bank ? <ProviderLogo xml={BANK_LOGOS[bank.svg]} size={logo} radius={logo * 0.3} fit />
              : <WIcon name="person" size={logo * 0.6} color={colors.blue} />}
          <View style={styles.recMid}>
            <Text style={[styles.recName, { fontSize: 16 * k }]} numberOfLines={1}>{contact.name}</Text>
            <Text style={[styles.recSub, { fontSize: 13 * k }]} numberOfLines={1}>{sub}</Text>
          </View>
        </FadeIn>

        <View>
          <AmountDisplay value={amount} size={(tight ? 42 : isShort ? 50 : 68) * k} maxWidth={Math.min(width, 600) - 60} shakes={shakes} />
          <Text style={[styles.hint, { fontSize: 14 * k }, warn && styles.warn]}>{hint}</Text>
        </View>

        {tight ? null : <View style={styles.chips}>
          {chips.map((value, i) => {
            const on = amount === String(value);
            return (
              <FadeIn key={value} delay={80 + i * 45}>
                <PressScale style={[styles.chip, { minHeight: (isShort ? 36 : 42) * k, paddingHorizontal: 17 * k }, on && styles.chipOn]} scaleTo={0.9} onPress={() => { tap(); setAmount(String(value)); }} accessibilityLabel={`${value} US dollars`} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}>
                  <Text style={[styles.chipText, { fontSize: 15 * k }, on && styles.chipTextOn]}>${value}</Text>
                </PressScale>
              </FadeIn>
            );
          })}
        </View>}

        <FadeIn delay={120}>
          <BrandCard style={{ paddingVertical: (tight ? 7 : isShort ? 10 : 16) * k }}>
            <Text style={[styles.getLabel, { fontSize: 14 * k }]}>{getsLabel(contact.name)}</Text>
            <RollingNumber text={fmtGmd(quote ? quote.receiveGmd : 0)} size={(isShort ? 30 : 38) * k} maxWidth={Math.min(width, 600) - 76} color={colors.white} />
            <Text style={[styles.rate, { fontSize: 13 * k }]} numberOfLines={1}>{rateNote}</Text>
          </BrandCard>
        </FadeIn>
      </ScrollView>

      <Keypad style={styles.keypad} keyHeight={Math.round(Math.min(Math.max(height * 0.068, 40), 78))} onDigit={press} onBackspace={() => setAmount((now) => now.slice(0, -1))} leftAux="." leftAuxLabel="Decimal point" leftAuxPress={() => press('.')} onEnter={() => canReview && review()} />
      <View style={styles.footer}>
        <PrimaryButton label={quote ? 'Review and pay' : 'Enter an amount'} disabled={!canReview} onPress={review} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: 20, gap: 8 },
  recipient: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', maxWidth: '100%', backgroundColor: colors.bg, borderRadius: 20, borderCurve: 'continuous', paddingVertical: 7, paddingLeft: 8, paddingRight: 18 },
  recMid: { marginLeft: 10, flexShrink: 1 },
  recName: { fontFamily: fonts.bold, color: colors.ink },
  recSub: { fontFamily: fonts.regular, color: colors.gray, marginTop: 1 },
  hint: { fontFamily: fonts.regular, color: colors.gray, textAlign: 'center', marginTop: 2 },
  warn: { fontFamily: fonts.bold, color: colors.brandRed },
  chips: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  chip: { borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fieldBg },
  chipOn: { backgroundColor: colors.blue },
  chipText: { fontFamily: fonts.bold, color: colors.ink },
  chipTextOn: { color: colors.white },
  getLabel: { fontFamily: fonts.regular, color: 'rgba(255,255,255,0.9)' },
  rate: { fontFamily: fonts.regular, color: 'rgba(255,255,255,0.88)', marginTop: 2 },
  keypad: { marginTop: 6 },
  footer: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10 },
});
