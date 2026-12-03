// Responsive borderless numeric keypad for create, confirm and unlock PIN screens.
import React from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import WIcon from './Icon';
import { colors, fonts } from '../theme';

export default function Keypad({ onDigit, onBackspace, leftAux, leftAuxPress, leftAuxLabel }) {
  const { width, height } = useWindowDimensions();
  const cellWidth = Math.max(48, Math.min(84, (width - 32) / 3));
  const cellHeight = Math.max(48, Math.min(76, Math.floor((height - 340) / 5)));
  const digitSize = Math.max(24, Math.min(34, Math.round(cellHeight * 0.45)));
  const backspaceSize = Math.max(22, Math.min(30, Math.round(cellHeight * 0.4)));
  const cellSize = { width: cellWidth, height: cellHeight, minWidth: 48, minHeight: 48 };
  const digitStyle = { fontSize: digitSize };
  const rows = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];

  const renderKey = (key, label, onPress, child) => (
    <Pressable
      key={key}
      style={({ pressed }) => [styles.cell, cellSize, pressed ? styles.pressed : null]}
      onPress={onPress}
      android_ripple={{ color: '#EAF0F8', borderless: true }}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {child}
    </Pressable>
  );

  return (
    <View style={styles.grid}>
      {rows.map((row) => (
        <View key={row.join()} style={styles.row}>
          {row.map((digit) => renderKey(digit, `Digit ${digit}`, () => onDigit(String(digit)), <Text style={[styles.digit, digitStyle]}>{digit}</Text>))}
        </View>
      ))}
      <View style={styles.row}>
        {leftAux
          ? renderKey('aux', leftAuxLabel || 'Keypad auxiliary action', leftAuxPress, <Text style={[styles.aux, { fontSize: Math.max(12, Math.min(15, digitSize * 0.44)) }]}>{leftAux}</Text>)
          : <View style={[styles.cell, cellSize]} accessible={false} />}
        {renderKey('zero', 'Digit 0', () => onDigit('0'), <Text style={[styles.digit, digitStyle]}>0</Text>)}
        {renderKey('backspace', 'Backspace', onBackspace, <WIcon name="backspace" size={backspaceSize} color="#111111" />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', justifyContent: 'center' },
  cell: { alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  digit: { fontFamily: fonts.regular, color: colors.inkDark },
  aux: { fontFamily: fonts.bold, color: '#111111', letterSpacing: 0.4 },
  pressed: { opacity: 0.55 },
});
