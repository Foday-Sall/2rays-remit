// Transaction row. Compact mode (dashboard reference): clean two-line rows
// without icon circles — bold navy title, gray date, right-aligned amount.
// Full mode (history) keeps the tinted icon circle. Amounts are GMD by
// default; tx.currency === 'USD' renders the +$ style of the reference.
import React from 'react';
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from 'react-native';
import WIcon from './Icon';
import { colors, fonts } from '../theme';
import { fmtGmd, fmtTxDate } from '../lib/format';

const ICONS = {
  send: { icon: 'airplane', bg: colors.periwinkle, tint: colors.blue },
  topup: { icon: 'arrowdown', bg: colors.paleGreen, tint: colors.positive },
  bank: { icon: 'bank', bg: colors.paleRed, tint: colors.brandRed },
  wallet: { icon: 'airplane', bg: colors.periwinkle, tint: colors.blue },
};

function amountLabel(tx) {
  const positive = tx.amount > 0;
  if (tx.currency === 'USD') {
    const v = Math.abs(tx.amount).toFixed(2);
    return (positive ? '+$' : '-$') + v;
  }
  return fmtGmd(tx.amount);
}

export default function TransactionRow({ tx, compact = false, onPress }) {
  const { width } = useWindowDimensions();
  const S = width / 864;
  const s = (v) => v * S;
  const F = (v, min) => Math.max(v * S, min == null ? 11 : min);

  const meta = ICONS[tx.type] || ICONS.send;
  const positive = tx.amount > 0;
  const amountColor = tx.currency === 'USD' && positive ? colors.positive : colors.blue;
  const Body = (
    <View style={[compact ? styles.wrapCompact : styles.wrap, compact && { paddingVertical: Math.max(s(18), 14), minHeight: 56 }]}>
      {!compact && (
        <View style={[styles.circle, { backgroundColor: meta.bg }]}>
          <WIcon name={meta.icon} size={22} color={meta.tint} />
        </View>
      )}
      <View style={styles.mid}>
        <Text style={[styles.title, { fontSize: F(25, 16), lineHeight: F(29, 21) }, compact && { color: '#1B2653' }]} numberOfLines={2}>
          {tx.title}
        </Text>
        <Text style={[styles.date, { fontSize: F(19, 13), marginTop: s(4) }]}>{fmtTxDate(tx.date)}</Text>
      </View>
      <Text style={[styles.amount, { fontSize: F(25, 16), color: amountColor }]}>{amountLabel(tx)}</Text>
    </View>
  );
  if (!onPress) return Body;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => (pressed ? styles.pressed : null)}
      android_ripple={{ color: '#EAF0F8' }}
      accessibilityRole="button"
      accessibilityLabel={`View receipt: ${tx.title}, ${amountLabel(tx)}`}
    >
      {Body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  wrapCompact: { flexDirection: 'row', alignItems: 'center' },
  pressed: { opacity: 0.72 },
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  mid: { flex: 1, marginRight: 12 },
  title: { fontFamily: fonts.bold, color: colors.ink },
  date: { fontFamily: fonts.regular, color: '#87909F' },
  amount: { fontFamily: fonts.bold, textAlign: 'right' },
});
