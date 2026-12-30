import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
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
import { fmtUsd, fmtGmd } from '../../utils/money';
import { fmtGmPhone } from '../../utils/phoneFormat';
import { BANK_LOGOS } from '../../utils/providers';
import { getsLabel, hasRealName } from '../../utils/recipients';
import { makeQuote } from '../../utils/quote';
import { failure, tap } from '../../utils/haptics';
import { warmUpPayments } from '../../services/send/payments';
import { useMyPricing } from '../../services/send/limits';
import { useLivePricing, timeLabel } from '../../services/send/pricing';

const CHIPS = [25, 50, 100, 200];

// What the amount becomes after a key, or null when that key makes no sense, like a second dot.
export function nextAmount(amount, key) {
  if (key === '.') return amount.includes('.') ? null : `${amount || '0'}.`;
  if (/\.\d\d$/.test(amount)) return null;
  return amount === '0' ? key : amount + key;
}

export default function Amount() {
  const nav = useNavigation();
  const { wallet = null, bank = null, contact = { name: 'New recipient', phone: '' } } = useRoute().params || {};
  const { isTablet, ui, width, height, isShort } = useResponsive();
  const insets = useSafeAreaInsets();
  const tight = height - insets.top - insets.bottom < 620; // no room for shortcuts next to the keypad
  const [amount, setAmount] = useState('');
  const [shakes, setShakes] = useState(0);
  const { pricing: prices, updatedAt, status, slow } = useLivePricing();
  const pricing = useMyPricing(prices);
  useEffect(() => { warmUpPayments(); }, []);
  const numeric = Number(amount);
  const quote = makeQuote(numeric, pricing);
  const payoutName = wallet?.name || bank?.name || contact.provider || '2Rays wallet';
  const rateNote = status === 'loading' ? (slow ? 'Slow connection. Getting the latest rate...' : 'Getting the latest rate...')
    : status === 'cached' ? `Couldn't update. Rate from ${timeLabel(updatedAt)}, may change.`
      : status === 'failed' ? "Couldn't load rates. Check your connection." : `$1 = D ${pricing.rate.toFixed(2)} · updated ${timeLabel(updatedAt)}`;
  const tooLow = !!pricing && numeric > 0 && numeric < pricing.minUsd;
  const most = pricing?.maxUsd.toLocaleString('en-US', { minimumFractionDigits: pricing.maxUsd % 1 ? 2 : 0 });
  const hint = !pricing ? ' ' : pricing.reached ? 'You reached your sending limit for now. Try again later.' : tooLow ? `Minimum is ${fmtUsd(pricing.minUsd)}` : quote ? `Fee ${fmtUsd(quote.feeUsd)} · You pay ${fmtUsd(quote.totalUsd)}` : `Send $${pricing.minUsd} to $${most}`;
  const k = isTablet ? ui : 1;
  const logo = (isShort ? 34 : 42) * k;
  const sub = wallet ? (hasRealName(contact.name) ? `${fmtGmPhone(contact.phone)} · ${wallet.name}` : wallet.name) : bank ? `${contact.phone} · ${bank.name}` : contact.phone;

  const press = (key) => {
    const next = nextAmount(amount, key);
    if (next !== null && !(Number(next) > pricing?.maxUsd)) return setAmount(next);
    setShakes((n) => n + 1);
    failure();
  };

  const review = () => quote && nav.navigate('ConfirmSend', { contact: { ...contact, provider: payoutName }, quote, wallet, bank });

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
          <Text style={[styles.hint, { fontSize: 14 * k }, (tooLow || pricing?.reached) && styles.warn]}>{hint}</Text>
        </View>

        {tight ? null : <View style={styles.chips}>
          {CHIPS.filter((value) => !pricing || (value >= pricing.minUsd && value <= pricing.maxUsd)).map((value, i) => {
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

      <Keypad style={styles.keypad} keyHeight={Math.round(Math.min(Math.max(height * 0.068, 40), 78))} onDigit={press} onBackspace={() => setAmount((now) => now.slice(0, -1))} leftAux="." leftAuxLabel="Decimal point" leftAuxPress={() => press('.')} onEnter={() => status !== 'failed' && review()} />
      <View style={styles.footer}>
        <PrimaryButton label={quote ? 'Review and pay' : 'Enter an amount'} disabled={!quote || status === 'failed'} onPress={review} />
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
