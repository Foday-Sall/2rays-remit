// `fit` shows a wide logo whole inside the tile.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { svgName } from './svgName';

export default function ProviderLogo({ xml, size = 48, w, h, radius, fit = false }) {
  const height = h || size;
  // On the web a logo that is a long word gets a wide tile, so it can be read.
  const [, , across, down] = xml.match(/viewBox="([^"]+)"/)?.[1].split(/[ ,]+/).map(Number) || [];
  const width = w || (across / down > 1.8 ? height * 2.2 : size);
  const boxRadius = radius != null ? radius : Math.min(width, height) * 0.28;
  const inner = fit ? 0.86 : 1;
  const [drawing, name] = svgName(xml);
  return (
    <View style={[styles.tile, { width, height, borderRadius: boxRadius }]} accessible={!!name} accessibilityLabel={name} accessibilityRole={name ? 'image' : undefined}>
      <SvgXml
        xml={drawing}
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
