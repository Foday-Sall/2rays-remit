import React from 'react';
import { StyleSheet } from 'react-native';
import { useAppWindow } from '../../platform/window';
import RemitLogo from '../brand/RemitLogo';

// A laptop card is shorter than a phone, and the side menu already shows the logo.
export default function PinLogo() {
  const { big, menu } = useAppWindow();
  if (menu) return null;
  return <RemitLogo width={big ? 96 : 146} height={big ? 107 : 162} style={styles.logo} />;
}

const styles = StyleSheet.create({
  logo: { marginBottom: 22 },
});
