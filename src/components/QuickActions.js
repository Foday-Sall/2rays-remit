import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import sendIcon from '../lib/custom/send_icon';
import topupIcon from '../lib/custom/topup_icon';
import { colors, fonts } from '../theme';

const ACTIONS = [
  { key: 'send', label: 'Send', icon: sendIcon, color: '#B9C9F7' },
  { key: 'topup', label: 'Top Up', icon: topupIcon, color: '#A76AE9' },
];

export default function QuickActions({ onAction }) {
  return (
    <View style={styles.row}>
      {ACTIONS.map((action) => (
        <Pressable key={action.key} style={({ pressed }) => [styles.item, pressed && styles.pressed]} onPress={() => onAction(action.key)} accessibilityRole="button" accessibilityLabel={action.label}>
          <View style={[styles.circle, { backgroundColor: action.color }]}><SvgXml xml={action.icon} width={54} height={54} /></View>
          <Text style={styles.label}>{action.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 48, marginTop: 30, marginBottom: 8 },
  item: { alignItems: 'center', minWidth: 92 },
  circle: { width: 108, height: 108, borderRadius: 54, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bold, fontSize: 18, color: '#111111', marginTop: 10 },
  pressed: { opacity: 0.72 },
});
