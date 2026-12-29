// Brand logo as an app-icon tile: the artwork fills the rounded square edge to edge, with a
// hairline ring so light logos (and Wave's cyan) stay distinct from the UI around them.
// `fit` keeps the old padded white tile for wide bank wordmarks.
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { SvgXml } from 'react-native-svg';

export default function ProviderLogo({ xml, size = 48, w, h, radius, fit = false }) {
  const height = h || size;
  // On the web a logo that is a long word gets a wide tile, so it can be read.
  const [, , across, down] = (Platform.OS === 'web' && xml.match(/viewBox="([^"]+)"/)?.[1].split(/[ ,]+/).map(Number)) || [];
  const width = w || (across / down > 1.8 ? height * 2.2 : size);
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
