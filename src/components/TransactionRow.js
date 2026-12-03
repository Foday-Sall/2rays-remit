// Transaction row (dashboard reference): 48px tinted icon circle,
// two-line title + gray date, right-aligned amount (negative brand blue /
// positive green).
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import WIcon from './Icon';
import { colors, fonts } from '../theme';
import { fmtGmd, fmtTxDate } from '../lib/format';

const ICONS = {
  send: { icon: 'airplane', bg: colors.periwinkle, tint: colors.blue },
  topup: { icon: 'arrowdown', bg: colors.paleGreen, tint: colors.positive },
  bank: { icon: 'bank', bg: colors.paleRed, tint: colors.brandRed },
  wallet: { icon: 'airplane', bg: colors.periwinkle, tint: colors.blue },
};

export default function TransactionRow({ tx, compact = false, onPress }) {
  const meta = ICONS[tx.type] || ICONS.send;
  const positive = tx.amount > 0;
  const Body = (
    <View style={styles.wrap}>
      <View style={[styles.circle, { backgroundColor: meta.bg }]}>
        <WIcon name={meta.icon} size={compact ? 20 : 22} color={meta.tint} />
      </View>
      <View style={styles.mid}>
        <Text style={styles.title} numberOfLines={2}>
          {tx.title}
        </Text>
        <Text style={styles.date}>{fmtTxDate(tx.date)}</Text>
      </View>
      <Text style={[styles.amount, { color: positive ? colors.positive : colors.blue }]}>
        {fmtGmd(tx.amount)}
      </Text>
    </View>
  );
  if (!onPress) return Body;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => pressed ? styles.pressed : null}
      android_ripple={{ color: '#EAF0F8' }}
      accessibilityRole="button"
      accessibilityLabel={`View receipt: ${tx.title}, ${fmtGmd(tx.amount)}`}
    >
      {Body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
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
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, lineHeight: 19 },
  date: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray, marginTop: 2 },
  amount: { fontFamily: fonts.bold, fontSize: 15, textAlign: 'right' },
});
