import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { colors } from '../theme';
import { useAppWindow, WIDE } from './window';

// The same tree at every size, so resizing the window never restarts the app.
export default function Frame({ children }) {
  const wide = useWindowDimensions().width > WIDE;
  const { width, height } = useAppWindow();
  return (
    <View style={[{ flex: 1 }, wide && { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }]}>
      <View style={wide ? { width, height, overflow: 'hidden', borderRadius: 32, borderWidth: 1, borderColor: colors.border } : { flex: 1 }}>{children}</View>
    </View>
  );
}
