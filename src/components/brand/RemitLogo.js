import React from 'react';
import { SvgXml } from 'react-native-svg';
import remitLogo from '../../icons/remitLogo';

// onDark: red arch kept, everything else white, so the logo sits straight on the blue header.
const darkXml = remitLogo.replaceAll('#424CA7', '#FFFFFF').replace('id="word-2rays" fill="#E43B16"', 'id="word-2rays" fill="#FFFFFF"');

export default function RemitLogo({ width = 52, height = width * 1.11, style, onDark = false }) {
  return (
    <SvgXml
      xml={onDark ? darkXml : remitLogo}
      width={width}
      height={height}
      style={style}
      accessibilityLabel="2Rays Remit"
      accessible
    />
  );
}
