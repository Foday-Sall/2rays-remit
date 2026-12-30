import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import WIcon from './Icon';
import useResponsive from '../../hooks/useResponsive';
import { fonts, colors } from '../../theme';
import useKeys from '../../platform/useKeys';
import { tap } from '../../utils/haptics';

const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

function Key({ label, onPress, height, children }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.cell, { height }, pressed && styles.pressed]}
      onPress={() => {
        tap();
        onPress?.();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
    </Pressable>
  );
}

export default function Keypad({ onDigit, onBackspace, leftAux, leftAuxPress, leftAuxLabel, onFingerprint, onEnter, keyHeight: wanted, style }) {
  const { width, height } = useResponsive();
  useKeys({ onDigit, onDot: leftAux === '.' ? leftAuxPress : undefined, onBackspace, onEnter });
  const keypadWidth = clamp(width - 56, 280, 360);
  const keyHeight = wanted || clamp(Math.round(height * 0.085), 56, 76);
  const digitSize = keyHeight < 56 ? 27 : keyHeight < 66 ? 32 : 40;
  const digitStyle = [styles.digit, { fontSize: digitSize, lineHeight: digitSize + 10 }];

  return (
    <View style={[styles.grid, { width: keypadWidth }, style]}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((d) => (
            <Key key={d} label={`Digit ${d}`} height={keyHeight} onPress={() => onDigit(d)}>
              <Text style={digitStyle}>{d}</Text>
            </Key>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {onFingerprint ? (
          <Key label="Unlock with fingerprint or Face ID" height={keyHeight} onPress={onFingerprint}>
            <WIcon name="fingerprint" size={34} color={colors.blue} />
          </Key>
        ) : leftAux ? (
          <Key label={leftAuxLabel || 'Keypad action'} height={keyHeight} onPress={leftAuxPress}>
            <Text style={leftAux.length === 1 ? digitStyle : styles.aux}>{leftAux}</Text>
          </Key>
        ) : (
          <View style={[styles.cell, { height: keyHeight }]} />
        )}
        <Key label="Digit 0" height={keyHeight} onPress={() => onDigit('0')}>
          <Text style={digitStyle}>0</Text>
        </Key>
        <Key label="Backspace" height={keyHeight} onPress={onBackspace}>
          <WIcon name="backspace" size={26} color={colors.inkDark} />
        </Key>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { alignSelf: 'center', marginTop: 18, gap: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: { width: '30%', alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  digit: { fontFamily: fonts.regular, color: colors.inkDark },
  aux: { fontFamily: fonts.bold, fontSize: 16, letterSpacing: 0.3, color: colors.inkDark },
  pressed: { opacity: 0.42, backgroundColor: '#F2F6FA' },
});
