import React from 'react';
import { View } from 'react-native';
export function LinearGradient({ colors, locations, start = { x: 0.5, y: 0 }, end = { x: 0.5, y: 1 }, style, children, ...rest }) {
  const angle = (Math.atan2(end.x - start.x, start.y - end.y) * 180) / Math.PI;
  const stops = colors.map((c, i) => (locations ? `${c} ${locations[i] * 100}%` : c)).join(',');
  return <View {...rest} style={[style, { backgroundImage: `linear-gradient(${angle}deg,${stops})` }]}>{children}</View>;
}
