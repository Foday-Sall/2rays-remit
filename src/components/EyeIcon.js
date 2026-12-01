// Balance show/hide eye toggle (dashboard reference) — outline eye glyphs.
import React from 'react';
import { SvgXml } from 'react-native-svg';

const EYE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.71 14.71a3 3 0 1 1-4.42-4.42"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

export function EyeIcon({ size = 26, color = '#FFFFFF' }) {
  return <SvgXml xml={EYE.replaceAll('currentColor', color)} width={size} height={size} />;
}

export function EyeOffIcon({ size = 26, color = '#FFFFFF' }) {
  return <SvgXml xml={EYE_OFF.replaceAll('currentColor', color)} width={size} height={size} />;
}
