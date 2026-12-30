import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useResponsive, { MAX_CONTENT_WIDTH } from '../../hooks/useResponsive';
import { colors } from '../../theme';

export default function Page({ children, edges = ['top', 'right', 'bottom', 'left'], bg = colors.bg }) {
  const { isTablet } = useResponsive();
  return (
    <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: bg }]}>
      <View style={[styles.column, isTablet && styles.wide]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 8 },
  wide: { maxWidth: 600 },
});
