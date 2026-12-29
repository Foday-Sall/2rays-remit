// Intro slide artwork built from real app moments: payout picker, payment methods, safety.
// Each piece mounts fresh when its slide becomes active, so the entrance replays.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';
import { FadeIn } from '../ui/Motion';
import ProviderLogo from './ProviderLogo';
import WIcon from '../ui/Icon';
import MetalCard from './MetalCard';
import { card, googlePay } from '../../icons/payMarks';
import ApplePayMark from './ApplePayMark';
import cashPickup from '../../icons/cashPickup';
import { WALLETS } from '../../utils/providers';
import { colors, fonts } from '../../theme';
import { fmtGmd, fmtUsd } from '../../utils/format';
import { makeQuote } from '../../utils/quote';

const SAMPLE = makeQuote(50);

function Radio({ on }) {
  return <View style={[styles.radio, on && styles.radioOn]}>{on ? <Text style={styles.tick}>✓</Text> : null}</View>;
}

// A real quote, the same numbers the Amount screen shows for $50.
export function RatePill() {
  return (
    <FadeIn delay={700} style={styles.quote}>
      <View style={styles.quoteSide}>
        <Text style={styles.quoteLabel}>You send</Text>
        <Text style={styles.quoteValue}>{fmtUsd(SAMPLE.sendUsd)}</Text>
      </View>
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path d="M5 12h14M13 6l6 6-6 6" stroke={colors.grayBlue} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
      <View style={[styles.quoteSide, styles.quoteRight]}>
        <Text style={styles.quoteLabel}>They get</Text>
        <Text style={styles.quoteValue}>{fmtGmd(SAMPLE.receiveGmd)}</Text>
      </View>
    </FadeIn>
  );
}

export function WalletArt({ width }) {
  return (
    <View style={[styles.card, styles.list, { width }]}>
      {WALLETS.map((w, i) => (
        <FadeIn key={w.id} delay={100 + i * 120} style={[styles.row, i === 0 && styles.rowOn]}>
          <ProviderLogo xml={w.svg} size={40} radius={12} fit={!!w.fit} />
          <Text style={styles.rowName}>{w.name}</Text>
          <Radio on={i === 0} />
        </FadeIn>
      ))}
      <FadeIn delay={100 + WALLETS.length * 120} style={styles.row}>
        <ProviderLogo xml={cashPickup} size={40} radius={20} />
        <Text style={styles.rowName}>Cash pickup</Text>
        <Radio />
      </FadeIn>
    </View>
  );
}

// Wide tiles, so each mark is big enough to read.
function PayBadge({ kind }) {
  return (
    <View style={[styles.badge, kind === 'apple' && styles.badgeDark, kind === 'card' && styles.badgeBare]}>
      {kind === 'card' ? <ProviderLogo xml={card} size={38} radius={11} /> : null}
      {kind === 'apple' ? <ApplePayMark width={48} /> : null}
      {kind === 'google' ? <SvgXml xml={googlePay} width={46} height={19} /> : null}
    </View>
  );
}

const METHODS = [
  { kind: 'card', name: 'Debit or credit card', note: 'Visa, Mastercard, Amex' },
  { kind: 'apple', name: 'Apple Pay', note: 'On iPhone' },
  { kind: 'google', name: 'Google Pay', note: 'On Android' },
];

export function PayArt({ width }) {
  return (
    <View style={{ width }}>
      <FadeIn delay={60} style={styles.metal}>
        <MetalCard width={Math.min(width * 0.78, 300)} />
      </FadeIn>
      <View style={[styles.card, styles.list, styles.belowCard]}>
        {METHODS.map((m, i) => (
          <FadeIn key={m.kind} delay={300 + i * 140} style={[styles.row, i === 0 && styles.rowOn]}>
            <PayBadge kind={m.kind} />
            <View style={styles.grow}>
              <Text style={styles.rowName}>{m.name}</Text>
              <Text style={styles.rowNote}>{m.note}</Text>
            </View>
            <Radio on={i === 0} />
          </FadeIn>
        ))}
      </View>
    </View>
  );
}

const SAFETY = [
  { icon: 'lock', text: 'Your PIN or fingerprint opens the app' },
  { icon: 'security', text: 'Card details handled by Stripe, never stored by us' },
  { icon: 'fingerprint', text: 'Only you can sign in, with Google or Apple' },
];

export function SafeArt({ width }) {
  return (
    <View style={[styles.card, { width }]}>
      <FadeIn delay={80} style={styles.pinRow}>
        {[0, 1, 2, 3].map((i) => (
          <FadeIn key={i} delay={200 + i * 160}><View style={styles.pinDot} /></FadeIn>
        ))}
      </FadeIn>
      {SAFETY.map((s, i) => (
        <FadeIn key={s.icon} delay={900 + i * 160} style={styles.safeRow}>
          <View style={styles.safeIcon}><WIcon name={s.icon} size={18} color={colors.blue} /></View>
          <Text style={styles.safeText}>{s.text}</Text>
        </FadeIn>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.hairline, padding: 20 },
  list: { paddingVertical: 10, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 16, borderWidth: 1.5, borderColor: 'transparent' },
  rowOn: { borderColor: colors.ink },
  rowName: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  rowNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray, marginTop: 1 },
  grow: { flex: 1 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  tick: { color: colors.white, fontSize: 13, fontFamily: fonts.bold },
  quote: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 10, marginTop: 14, backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.hairline, paddingVertical: 12, paddingHorizontal: 16 },
  quoteSide: { flex: 1 },
  quoteRight: { alignItems: 'flex-end' },
  quoteLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue },
  quoteValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, marginTop: 2 },
  metal: { alignItems: 'center' },
  belowCard: { marginTop: 20 },
  badge: { width: 62, height: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  badgeBare: { borderWidth: 0 },
  badgeDark: { backgroundColor: '#000000', borderColor: '#000000' },
  pinRow: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingVertical: 10, marginBottom: 8 },
  pinDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.pinFilled },
  safeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  safeIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.paleCyan, alignItems: 'center', justifyContent: 'center' },
  safeText: { flex: 1, fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.ink },
});
