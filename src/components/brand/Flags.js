// Circular country flags.
// US flag: real circular USD flag asset from the Wave APK.
// Gambia flag: drawn to match Wave's circular-flag style (red/white/blue/white/green bands).
import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import usflagcircleXml from '../../../assets/icons/usflagcircle';
import gambiaflagXml from '../../../assets/icons/gambiaflag';

export function USFlag({ size = 40, style }) {
  return <SvgXml xml={usflagcircleXml} width={size} height={size} style={style} />;
}

export function GambiaFlag({ size = 40, style }) {
  // rounded here too: the SVG's own round mask is lost when several copies share a web page
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }, style]}>
      <SvgXml xml={gambiaflagXml} width={size} height={size} />
    </View>
  );
}
