// Primary pill button (dashboard reference: solid brand blue, pill radius).
import React from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';
import { tap } from '../lib/haptics';

export default function PrimaryButton({ label, onPress, disabled = false, style, textStyle }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.btn, disabled ? styles.btnDisabled : null, pressed && !disabled ? styles.pressed : null, style]}
      onPress={disabled ? undefined : () => { tap(); if (onPress) onPress(); }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Text style={[styles.label, disabled ? styles.labelDisabled : null, textStyle]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: colors.blue,
    borderRadius: 28,
    borderCurve: 'continuous',
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  btnDisabled: { backgroundColor: '#D6DEF4' },
  pressed: { opacity: 0.85 },
  label: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 16 },
  labelDisabled: { color: '#FFFFFF' },
});
