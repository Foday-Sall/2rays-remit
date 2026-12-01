// Quick actions (dashboard reference): three pastel circles with tinted
// icons and bold blue labels — Send / Top Up / Bank.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import WIcon from './Icon';
import { colors, fonts } from '../theme';

const ACTIONS = [
  { key: 'send', label: 'Send', icon: 'airplane', bg: colors.periwinkle, tint: colors.blue },
  { key: 'topup', label: 'Top Up', icon: 'savings', bg: colors.paleYellow, tint: colors.orange },
  { key: 'bank', label: 'Bank', icon: 'bank', bg: colors.paleRed, tint: colors.brandRed },
];

export default function QuickActions({ onAction }) {
  return (
    <View style={styles.row}>
      {ACTIONS.map((a) => (
        <TouchableOpacity
          key={a.key}
          style={styles.item}
          activeOpacity={0.8}
          onPress={() => onAction(a.key)}
          accessibilityRole="button"
          accessibilityLabel={a.label}
        >
          <View style={[styles.circle, { backgroundColor: a.bg }]}>
            <WIcon name={a.icon} size={26} color={a.tint} />
          </View>
          <Text style={styles.label}>{a.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 22, marginBottom: 6 },
  item: { alignItems: 'center' },
  circle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue, marginTop: 8 },
});
