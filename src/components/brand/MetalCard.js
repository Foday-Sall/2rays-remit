// The sender's own bank card, drawn still and plain. It is not a card from us, so it carries no name.
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect, Text } from 'react-native-svg';
import { colors, fonts } from '../../theme';

const W = 317;
const H = 200;

export default function MetalCard({ width = 300 }) {
  return (
    <View style={{ width }} accessible accessibilityLabel="A bank card">
      <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}>
        <Rect width={W} height={H} rx="18" fill={colors.ink} />
        <Rect x="26" y="58" width="46" height="34" rx="7" fill="#D9B466" />
        <Path d="M26 69h15M26 81h15M57 69h15M57 81h15M41 58v34M57 58v34M41 75h16" stroke="#8A6B2C" strokeWidth="1.4" fill="none" />
        <Path d="M88 66a14 14 0 0 1 0 18M95 61a22 22 0 0 1 0 28" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <Text x="26" y="134" fill="#FFFFFF" fontSize="20" fontFamily={fonts.bold} letterSpacing="2">•••• •••• •••• 4242</Text>
        <Circle cx="256" cy="167" r="17" fill="#FFFFFF" fillOpacity="0.85" />
        <Circle cx="276" cy="167" r="17" fill="#FFFFFF" fillOpacity="0.45" />
      </Svg>
    </View>
  );
}
