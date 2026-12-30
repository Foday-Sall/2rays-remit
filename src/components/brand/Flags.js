import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import usflagcircleXml from '../../../assets/icons/usflagcircle';
import gambiaflagXml from '../../../assets/icons/gambiaflag';

export function USFlag({ size = 40, style }) {
  return (
    <View style={[{ width: size, height: size }, style]} accessible accessibilityLabel="Flag of the USA" accessibilityRole="image">
      <SvgXml xml={usflagcircleXml} width={size} height={size} />
    </View>
  );
}

export function GambiaFlag({ size = 40, style }) {
  // Rounded here too: the drawing loses its own round mask when several copies share a web page.
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }, style]} accessible accessibilityLabel="Flag of The Gambia" accessibilityRole="image">
      <SvgXml xml={gambiaflagXml} width={size} height={size} />
    </View>
  );
}
