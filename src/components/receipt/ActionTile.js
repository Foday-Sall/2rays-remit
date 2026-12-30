import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts } from '../../theme';

export default function ActionTile({ label, onPress, accent, children }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
      <Text style={[styles.tileLabel, accent && styles.tileAccent]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', minWidth: 96, gap: 10 },
  pressed: { opacity: 0.6 },
  tileLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  tileAccent: { color: colors.blue },
});
