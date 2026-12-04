// Send / Top Up quick actions — sized to the approved home reference
// (104px circles in the 864px-wide mockup => s(104)). The supplied SVGs
// already include their own circular backgrounds, so they render at the
// full circle size. Springy press feedback keeps the screen feeling alive.
import React, { useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import sendIcon from '../lib/custom/send_icon';
import topupIcon from '../lib/custom/topup_icon';
import { fonts } from '../theme';

const ACTIONS = [
  { key: 'send', label: 'Send', icon: sendIcon },
  { key: 'topup', label: 'Top Up', icon: topupIcon },
];

function ActionButton({ action, circle, fontSize, onPress }) {
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.92, speed: 34, bounciness: 6, useNativeDriver: true }).start();
  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, speed: 22, bounciness: 8, useNativeDriver: true }).start();
  return (
    <Pressable
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={() => onPress(action.key)}
      accessibilityRole="button"
      accessibilityLabel={action.label}
      style={styles.item}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <SvgXml xml={action.icon} width={circle} height={circle} />
      </Animated.View>
      <Text style={[styles.label, { fontSize }]}>{action.label}</Text>
    </Pressable>
  );
}

export default function QuickActions({ onAction, style }) {
  const { width } = useWindowDimensions();
  const S = width / 864;
  // Big, easy targets: circles 76-96dp, labels never smaller than 18sp.
  const circle = Math.round(Math.min(Math.max(104 * S, 76), 96));
  const fontSize = Math.max(26 * S, 18);
  return (
    <View style={[styles.row, { gap: Math.max(82 * S, 48) }, style]}>
      {ACTIONS.map((action) => (
        <ActionButton key={action.key} action={action} circle={circle} fontSize={fontSize} onPress={onAction} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', marginTop: 30, marginBottom: 8 },
  item: { alignItems: 'center', minWidth: 92 },
  label: { fontFamily: fonts.bold, color: '#111111', marginTop: 10 },
});
