import React from 'react';
import { Text, StyleSheet } from 'react-native';
import Keypad from '../ui/Keypad';
import PinDots from './PinDots';
import { PIN_DIGITS } from '../../utils/pinLength';
import { colors, fonts } from '../../theme';

export default function PinEntry({ title, hint, value, setValue, error, digits = PIN_DIGITS, leftAux, leftAuxPress, leftAuxLabel }) {
  return (
    <>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <PinDots count={digits} filled={value.length} error={error} />
      <Text style={[styles.hint, error && styles.errorText]}>{error ? 'Wrong PIN — try again' : hint}</Text>
      <Keypad
        onDigit={(digit) => setValue((current) => (current + digit).slice(0, digits))}
        onBackspace={() => setValue((current) => current.slice(0, -1))}
        leftAux={leftAux}
        leftAuxPress={leftAuxPress}
        leftAuxLabel={leftAuxLabel}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.regular, fontSize: 28, lineHeight: 35, color: colors.inkDark, textAlign: 'center', marginBottom: 30 },
  hint: { minHeight: 20, marginTop: 15, marginBottom: 0, fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, textAlign: 'center' },
  errorText: { color: colors.error },
});
