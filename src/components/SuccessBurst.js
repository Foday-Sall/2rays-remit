// The "peak" moment after a transfer: the check pops in with a spring and a
// soft ring expands and fades around it. Transform + opacity only; skipped
// (static check) when the OS "reduce motion" setting is on.
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import WIcon from './Icon';
import { useReduceMotion } from './Motion';
import { colors } from '../theme';

export default function SuccessBurst({ size = 96 }) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(reduce ? 1 : 0.4)).current;
  const ring = useRef(new Animated.Value(reduce ? 1 : 0)).current;

  useEffect(() => {
    if (reduce) return;
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 14 }),
      Animated.timing(ring, { toValue: 1, duration: 900, useNativeDriver: true }),
    ]).start();
  }, [reduce, pop, ring]);

  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.7] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.35, 0] });
  const box = size * 1.8;

  return (
    <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel="Transfer sent">
      <Animated.View
        style={[
          styles.ring,
          { width: size, height: size, borderRadius: size / 2, opacity: ringOpacity, transform: [{ scale: ringScale }] },
        ]}
      />
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <WIcon name="checkcircle" size={size} color={colors.positive} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', backgroundColor: colors.positive },
});
