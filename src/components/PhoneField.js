// USA phone input. Two visual modes:
//  - "underline": the cyan underline field from the Send Money reference
//  - "boxed": registration form field
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { maskPhone } from '../lib/format';
import { colors, fonts } from '../theme';

export default function PhoneField({ mode = 'boxed', value, onChange, placeholder = '(646) 555-0134', autoFocus = false }) {
  const digits = (value || '').replace(/\D/g, '');
  const display = maskPhone(digits);
  return (
    <View style={mode === 'boxed' ? styles.boxedWrap : styles.wrap}>
      {mode === 'boxed' ? <Text style={styles.label}>Phone number</Text> : null}
      <View style={mode === 'boxed' ? styles.boxedRow : styles.row}>
        <View style={mode === 'boxed' ? styles.boxedCode : styles.code}>
          <Text style={styles.codeText}>+1</Text>
        </View>
        <TextInput
          style={mode === 'boxed' ? styles.boxedInput : styles.input}
          value={display}
          onChangeText={(t) => onChange(t.replace(/\D/g, ''))}
          placeholder={placeholder}
          placeholderTextColor={colors.grayBlue}
          keyboardType="number-pad"
          textContentType="telephoneNumber"
          autoFocus={autoFocus}
          accessibilityLabel="Phone number, United States"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // boxed (registration)
  boxedWrap: { width: '100%' },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginBottom: 8 },
  boxedRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE4F2',
    borderRadius: 14,
    height: 56,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  boxedCode: {
    backgroundColor: '#EEF4FF',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  boxedInput: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  // underline (send money)
  wrap: { width: '100%' },
  row: { flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 10 },
  code: { paddingBottom: 10, marginRight: 10 },
  input: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.ink,
    borderBottomWidth: 2,
    borderBottomColor: colors.cyan,
    paddingBottom: 4,
  },
  codeText: { fontFamily: fonts.bold, fontSize: 20, color: colors.blue },
});
