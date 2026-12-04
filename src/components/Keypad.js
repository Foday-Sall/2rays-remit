import React from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import WIcon from './Icon';
import { fonts } from '../theme';
import { tap } from '../lib/haptics';

export default function Keypad({ onDigit, onBackspace, leftAux, leftAuxPress, leftAuxLabel }) {
  const { width } = useWindowDimensions();
  const keypadWidth = Math.min(Math.max(width - 56, 300), 360);
  const rows = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const renderKey = (key, label, onPress, child) => (
    <Pressable
      key={key}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
      onPress={() => {
        tap();
        if (onPress) onPress();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {child}
    </Pressable>
  );

  return (
    <View style={[styles.grid, { width: keypadWidth }]}>
      {rows.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map((digit) => renderKey(digit, `Digit ${digit}`, () => onDigit(String(digit)), <Text style={styles.digit}>{digit}</Text>))}
        </View>
      ))}
      <View style={styles.row}>
        {leftAux
          ? renderKey('aux', leftAuxLabel || 'Keypad auxiliary action', leftAuxPress, <Text style={styles.aux}>{leftAux}</Text>)
          : <View style={styles.cell} accessible={false} />}
        {renderKey('zero', 'Digit 0', () => onDigit('0'), <Text style={styles.digit}>0</Text>)}
        {renderKey('backspace', 'Backspace', onBackspace, <WIcon name="backspace" size={26} color="#111111" />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { alignSelf: 'center', marginTop: 18, gap: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', height: 76 },
  cell: { width: 86, minHeight: 70, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  digit: { fontFamily: fonts.regular, fontSize: 40, lineHeight: 50, color: '#111111' },
  aux: { fontFamily: fonts.bold, fontSize: 16, letterSpacing: 0.3, color: '#111111' },
  pressed: { opacity: 0.42, backgroundColor: '#F2F6FA' },
});
