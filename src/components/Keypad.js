// Borderless numeric keypad, exactly as the 2Rays PIN reference screen:
// 3x4 grid, plain glyphs on white (no circles, no ripples), generous
// spacing, "FORGOT?" style aux button bottom-left, dark backspace bottom-right.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import WIcon from './Icon';
import { colors, fonts } from '../theme';

const CELL = 84;

export default function Keypad({ onDigit, onBackspace, leftAux, leftAuxPress, leftAuxLabel }) {
  const rows = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  return (
    <View style={styles.grid}>
      {rows.map((row) => (
        <View key={row.join()} style={styles.row}>
          {row.map((d) => (
            <TouchableOpacity
              key={d}
              style={styles.cell}
              activeOpacity={0.4}
              onPress={() => onDigit(String(d))}
              accessibilityLabel={`Digit ${d}`}
            >
              <Text style={styles.digit}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {leftAux ? (
          <TouchableOpacity
            style={styles.cell}
            activeOpacity={0.4}
            onPress={leftAuxPress}
            accessibilityLabel={leftAuxLabel || 'Keypad auxiliary action'}
          >
            <Text style={styles.aux}>{leftAux}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.cell} />
        )}
        <TouchableOpacity
          style={styles.cell}
          activeOpacity={0.4}
          onPress={() => onDigit('0')}
          accessibilityLabel="Digit 0"
        >
          <Text style={styles.digit}>0</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.cell}
          activeOpacity={0.4}
          onPress={onBackspace}
          accessibilityLabel="Backspace"
        >
          <WIcon name="backspace" size={30} color="#111111" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', justifyContent: 'center' },
  cell: { width: CELL, height: 76, alignItems: 'center', justifyContent: 'center' },
  digit: {
    fontFamily: fonts.regular,
    fontSize: 34,
    color: colors.inkDark,
  },
  aux: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: '#111111',
    letterSpacing: 0.4,
  },
});
