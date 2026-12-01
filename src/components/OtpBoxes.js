// 6-digit OTP entry: hidden input + 6 boxes with cyan underlines.
import React, { useRef } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { colors } from '../theme';

export default function OtpBoxes({ value, onChange, autoFocus = true, error = false }) {
  const ref = useRef(null);
  const chars = (value || '').split('');
  return (
    <View>
      <TextInput
        ref={ref}
        style={styles.hidden}
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus={autoFocus}
        caretHidden
        accessibilityLabel="Verification code"
      />
      <View style={styles.row} pointerEvents="none">
        {Array.from({ length: 6 }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.box,
              chars[i] ? styles.boxFilled : null,
              error ? styles.boxError : null,
            ]}
          >
            <View style={chars[i] ? styles.tickFilled : styles.tick} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  box: { width: 44, height: 52, alignItems: 'center', justifyContent: 'flex-end' },
  tick: { width: 24, height: 2, backgroundColor: colors.cyan },
  tickFilled: { width: 24, height: 2, backgroundColor: colors.blue },
  boxError: { transform: [{ translateX: 2 }] },
});
