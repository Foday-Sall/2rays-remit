// Brand logo as an app-icon tile: the artwork fills the rounded square edge to edge, with a
// hairline ring so light logos (and Wave's cyan) stay distinct from the UI around them.
// `fit` keeps the old padded white tile for wide bank wordmarks.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';

export default function ProviderLogo({ xml, size = 48, w, h, radius, fit = false }) {
  const width = w || size;
  const height = h || size;
  const boxRadius = radius != null ? radius : Math.min(width, height) * 0.28;
  const inner = fit ? 0.86 : 1;
  return (
    <View style={[styles.tile, { width, height, borderRadius: boxRadius }]}>
      <SvgXml
        xml={xml}
        width={width * inner}
        height={height * inner}
        preserveAspectRatio={fit ? 'xMidYMid meet' : 'xMidYMid slice'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(15,23,42,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
