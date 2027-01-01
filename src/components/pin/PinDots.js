import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import useReduceMotion from '../../hooks/useReduceMotion';
import { PIN_DIGITS } from '../../utils/pinLength';
import { colors } from '../../theme';

const SWING = 6;

export default function PinDots({ count = PIN_DIGITS, filled = 0, error = false }) {
  const reduce = useReduceMotion();
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!error || reduce) return undefined;
    x.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(x, { toValue: SWING, duration: 70, useNativeDriver: true }),
      Animated.timing(x, { toValue: -SWING, duration: 110, useNativeDriver: true }),
      Animated.timing(x, { toValue: SWING, duration: 110, useNativeDriver: true }),
      Animated.timing(x, { toValue: -SWING, duration: 110, useNativeDriver: true }),
      Animated.timing(x, { toValue: 0, duration: 100, useNativeDriver: true }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [error, reduce, x]);

  return (
    <Animated.View style={[styles.row, { transform: [{ translateX: x }] }]}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.dot, i < filled ? styles.filled : styles.empty]} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 20 },
  dot: { width: 16, height: 16, borderRadius: 8, marginHorizontal: 12 },
  empty: { backgroundColor: colors.pinEmpty },
  filled: { backgroundColor: colors.pinFilled },
});
