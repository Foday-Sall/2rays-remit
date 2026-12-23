// Common screen wrapper: safe-area + background + optional padding.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';

export default function Screen({ children, bg = colors.bg, pad = 0, edges = ['top', 'right', 'bottom', 'left'] }) {
  return (
    <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: bg }]}>
      <View style={[styles.inner, pad ? { paddingHorizontal: pad } : null]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  inner: { flex: 1 },
});
