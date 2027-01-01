import React from 'react';
import { Text, StyleSheet, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import PinLayout from '../../components/pin/PinLayout';
import PinDots from '../../components/pin/PinDots';
import Keypad from '../../components/ui/Keypad';
import RemitLogo from '../../components/brand/RemitLogo';
import useResponsive from '../../hooks/useResponsive';
import usePinCheck from '../../hooks/usePinCheck';
import { useAppWindow } from '../../platform/window';
import { colors, fonts } from '../../theme';

export default function Unlock() {
  const nav = useNavigation();
  const check = usePinCheck({ prompt: 'Unlock 2Rays', onPass: (old) => nav.reset({ index: 0, routes: [old ? { name: 'CreatePin', params: { old } } : { name: 'Main' }] }) });
  const { compact } = useResponsive();
  const { big } = useAppWindow();
  const logo = compact || big ? { width: 112, height: 125 } : { width: 176, height: 196 };
  const forgot = () => nav.navigate('ForgotPin');
  return (
    <PinLayout compact>
      <RemitLogo width={logo.width} height={logo.height} style={styles.unlockLogo} />
      <Text style={styles.unlockTitle} accessibilityRole="header">Your secret code is required to unlock 2Rays Remit</Text>
      <PinDots count={check.digits} filled={check.filled} error={check.error} />
      <Text style={styles.unlockHint} accessibilityLiveRegion="polite">{check.message}</Text>
      <Keypad {...check.keypad} />
      <Pressable style={styles.forgot} onPress={forgot} hitSlop={8} accessibilityRole="button" accessibilityLabel="Forgot PIN">
        <Text style={styles.forgotText}>Forgot PIN?</Text>
      </Pressable>
    </PinLayout>
  );
}

const styles = StyleSheet.create({
  unlockLogo: { marginBottom: 18 },
  unlockTitle: { maxWidth: 350, fontFamily: fonts.regular, fontSize: 20, lineHeight: 27, color: colors.inkDark, textAlign: 'center', marginBottom: 26 },
  unlockHint: { minHeight: 20, fontFamily: fonts.regular, fontSize: 13, color: colors.error, marginTop: 12 },
  forgot: { paddingVertical: 12, paddingHorizontal: 24 },
  forgotText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
});
