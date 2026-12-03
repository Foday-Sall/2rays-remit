import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import sendIcon from '../lib/custom/sendIcon';
import creditIcon from '../lib/custom/creditIcon';
import { colors, fonts } from '../theme';

const ACTIONS = [
  { key: 'send', label: 'Send', icon: sendIcon },
  { key: 'topup', label: 'Top Up', icon: creditIcon },
];

export default function QuickActions({ onAction }) {
  return (
    <View style={styles.row}>
      {ACTIONS.map((action) => (
        <Pressable
          key={action.key}
          style={({ pressed }) => [styles.item, pressed ? styles.pressed : null]}
          onPress={() => onAction(action.key)}
          android_ripple={{ color: '#E4EDFB', borderless: false }}
          accessibilityRole="button"
          accessibilityLabel={action.label}
        >
          <SvgXml xml={action.icon} width={54} height={54} />
          <Text style={styles.label}>{action.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, marginTop: 18, marginBottom: 2 },
  item: { flex: 1, minHeight: 94, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.hairline, elevation: 2, shadowColor: '#18316B', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, overflow: 'hidden' },
  pressed: { opacity: 0.78 },
  label: { color: colors.ink, fontFamily: fonts.bold, fontSize: 17, marginLeft: 12 },
});
