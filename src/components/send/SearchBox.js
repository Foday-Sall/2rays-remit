import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors, fonts } from '../../theme';
import WIcon from '../ui/Icon';

export default function SearchBox({ query, onChange, onClear }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.inputRow, focused && styles.inputOn]}>
      <WIcon name="phone" size={20} color={focused ? colors.blue : colors.grayBlue} />
      <TextInput
        style={styles.input}
        placeholder="Name or Gambian number"
        placeholderTextColor={colors.gray}
        value={query}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCorrect={false}
        returnKeyType="done"
        accessibilityLabel="Search a name or enter a phone number"
      />
      {query.length > 0 ? (
        <Pressable onPress={onClear} hitSlop={14} accessibilityRole="button" accessibilityLabel="Clear search">
          <WIcon name="backspace" size={20} color={colors.grayBlue} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, borderCurve: 'continuous', borderWidth: 2, borderColor: colors.bg, backgroundColor: colors.bg, paddingHorizontal: 16 },
  inputOn: { borderColor: colors.blue, backgroundColor: colors.white },
  input: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink, paddingVertical: 12, outlineStyle: 'none' },
});
