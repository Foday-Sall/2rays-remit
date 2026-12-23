// 2Rays Remit logo for the sending screen: the same artwork as everywhere else,
// sized to the footprint the old mark + wordmark used (about width x 0.8).
import React from 'react';
import { View } from 'react-native';
import RemitLogo from './RemitLogo';

export default function Logo({ width = 150, style }) {
  return (
    <View style={[{ alignItems: 'center' }, style]} pointerEvents="none">
      <RemitLogo width={width * 0.72} height={width * 0.8} />
    </View>
  );
}
