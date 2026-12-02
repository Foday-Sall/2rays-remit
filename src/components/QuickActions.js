// Quick actions (dashboard reference): four pastel circles with tinted
// icons and bold blue labels — Send / Wallets / Top Up / Bank.
// Pressable + ripple (Android) / opacity (iOS) for touch feedback.
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import WIcon from './Icon';
import { colors, fonts } from '../theme';

const ACTIONS = [
  { key: 'send', label: 'Send', icon: 'airplane', bg: colors.periwinkle, tint: colors.blue },
  { key: 'wallets', label: 'Wallets', icon: 'wallet', bg: colors.paleCyan, tint: colors.cyanText },
  { key: 'topup', label: 'Top Up', icon: 'savings', bg: colors.paleYellow, tint: colors.orange },
  { key: 'bank', label: 'Bank', icon: 'bank', bg: colors.paleRed, tint: colors.brandRed },
];

export default function QuickActions({ onAction }) {
  return (
    <View style={styles.row}>
      {ACTIONS.map((a) => (
        <Pressable
          key={a.key}
          style={({ pressed }) => [styles.item, pressed ? styles.itemPressed : null]}
          android_ripple={{ color: '#E4EDFB', borderless: true, radius: 36 }}
          onPress={() => onAction(a.key)}
          accessibilityRole="button"
          accessibilityLabel={a.label}
        >
          <View style={[styles.circle, { backgroundColor: a.bg }]}>
            <WIcon name={a.icon} size={26} color={a.tint} />
          </View>
          <Text style={styles.label}>{a.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-evenly', marginTop: 24, marginBottom: 8 },
  item: { alignItems: 'center', minWidth: 72, paddingVertical: 4 },
  itemPressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.blue, marginTop: 10 },
});
