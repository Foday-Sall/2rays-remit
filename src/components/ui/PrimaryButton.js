import React, { useEffect, useRef } from 'react';
import { Text, View, Animated, Easing, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import WIcon from './Icon';
import { PressScale, useReduceMotion, useResponsive } from './Motion';
import { colors, fonts } from '../../theme';

const CLEAR = 'rgba(255,255,255,0)';

// A band of light crosses the button every few seconds to point at the one thing to do next.
function Shine() {
  const at = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(at, { toValue: 1, duration: 1100, delay: 2000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [at]);
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
      <Animated.View style={[styles.shine, { transform: [{ translateX: at.interpolate({ inputRange: [0, 1], outputRange: [-160, 640] }) }, { rotate: '18deg' }] }]}>
        <LinearGradient colors={[CLEAR, 'rgba(255,255,255,0.32)', CLEAR]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fill} />
      </Animated.View>
    </View>
  );
}

export default function PrimaryButton({ label, onPress, disabled = false, style, textStyle, icon, shine = false }) {
  const { isTablet, ui } = useResponsive();
  const still = useReduceMotion();
  return (
    <PressScale
      style={[styles.btn, disabled && styles.btnDisabled, isTablet && { minHeight: 56 * ui }, style]}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      scaleTo={0.97}
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      {shine && !disabled && !still ? <Shine /> : null}
      {icon ? <WIcon name={icon} size={18} color={colors.white} /> : null}
      <Text style={[styles.label, disabled && styles.labelDisabled, isTablet && { fontSize: 16 * ui }, textStyle]} numberOfLines={1}>{label}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: colors.blue,
    borderRadius: 28,
    borderCurve: 'continuous',
    minHeight: 56,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  btnDisabled: { backgroundColor: colors.disabled },
  label: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 16 },
  labelDisabled: { color: colors.gray },
  clip: { borderRadius: 28, overflow: 'hidden' },
  shine: { position: 'absolute', top: -30, bottom: -30, left: 0, width: 90 },
  fill: { flex: 1 },
});
