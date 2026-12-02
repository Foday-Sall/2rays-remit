// Brand logo tile: renders a full-colour provider SVG inside a rounded
// white tile with a hairline border, so wallet/bank logos keep one
// consistent size, corner radius and clear space everywhere they appear
// (dashboard chips, Wallets list, Amount/ConfirmSend recipient rows).
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { colors } from '../theme';

export default function ProviderLogo({ xml, size = 48, w, h, radius }) {
  const width = w || size;
  const height = h || size;
  const boxRadius = radius != null ? radius : Math.min(width, height) * 0.3;
  return (
    <View style={[styles.tile, { width, height, borderRadius: boxRadius }]}>
      <SvgXml
        xml={xml}
        width={width * 0.86}
        height={height * 0.86}
        preserveAspectRatio="xMidYMid meet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
