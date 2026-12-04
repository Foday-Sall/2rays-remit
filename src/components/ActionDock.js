// Floating action bar at the bottom of the home screen — the two things people
// do most (send money, top up) sit in the thumb zone, big and clearly labelled.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WIcon from './Icon';
import { PressScale } from './Motion';
import { colors, fonts } from '../theme';
import { tap } from '../lib/haptics';

export const DOCK_HEIGHT = 72; // 8pt grid: 8 padding + 56 button + 8 padding

export default function ActionDock({ onSend, onTopUp }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 8) + 8 }]}>
      <View style={styles.dock}>
        <PressScale onPress={() => { tap(); onSend(); }} accessibilityLabel="Send money" style={[styles.button, styles.primary]} scaleTo={0.96}>
          <WIcon name="airplane" size={22} color="#FFFFFF" />
          <Text style={styles.primaryText}>Send money</Text>
        </PressScale>
        <PressScale onPress={() => { tap(); onTopUp(); }} accessibilityLabel="Top up" style={[styles.button, styles.secondary]} scaleTo={0.96}>
          <WIcon name="arrowdown" size={22} color={colors.blue} />
          <Text style={styles.secondaryText}>Top up</Text>
        </PressScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16 },
  dock: {
    flexDirection: 'row',
    gap: 8,
    padding: 8,
    borderRadius: 32,
    borderCurve: 'continuous',
    backgroundColor: '#FFFFFF',
    // soft shadow tinted with the brand indigo (never pure black)
    shadowColor: '#4F40E2',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  button: {
    flex: 1,
    height: 56,
    borderRadius: 24,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primary: { backgroundColor: colors.blue },
  secondary: { backgroundColor: '#EEF1FF' },
  primaryText: { fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' },
  secondaryText: { fontFamily: fonts.bold, fontSize: 16, color: colors.blue },
});
