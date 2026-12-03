// PIN entry indicator: 4 circles. Empty = light blue (PIN reference),
// filled = brand blue. Optional error shake.
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, useWindowDimensions } from 'react-native';
import { colors } from '../theme';

export default function PinDots({ count = 4, filled = 0, error = false }) {
  const { width } = useWindowDimensions();
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (error) {
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
    }
  }, [error]);

  const translateX = shake.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [Math.min(10, width * 0.025), 0, -Math.min(10, width * 0.025)],
  });

  return (
    <Animated.View style={[styles.row, { transform: [{ translateX }] }]}>
      {Array.from({ length: count }).map((_, i) => (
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
