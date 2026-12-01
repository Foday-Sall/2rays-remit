// Primary pill button (dashboard reference: solid brand blue, pill radius).
import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';

export default function PrimaryButton({ label, onPress, disabled = false, style, textStyle }) {
  return (
    <TouchableOpacity
      style={[styles.btn, disabled ? styles.btnDisabled : null, style]}
      activeOpacity={disabled ? 1 : 0.85}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.label, disabled ? styles.labelDisabled : null, textStyle]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: colors.blue,
    borderRadius: 28,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  btnDisabled: { backgroundColor: '#D6DEF4' },
  label: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 17 },
  labelDisabled: { color: '#FFFFFF' },
});
