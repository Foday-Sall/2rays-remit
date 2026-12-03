import React from 'react';
import { SvgXml } from 'react-native-svg';
import remitLogo from '../lib/custom/remitLogo';

export default function RemitLogo({ width = 52, height = width * 1.11, style }) {
  return (
    <SvgXml
      xml={remitLogo}
      width={width}
      height={height}
      style={style}
      accessibilityLabel="2Rays Remit"
      accessible
    />
  );
}
