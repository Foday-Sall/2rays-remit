// The "peak" moment after a transfer: the check pops in, a ring spreads and rays of light shoot out.
// Transform + opacity only; a static check when the OS "reduce motion" setting is on.
import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import WIcon from './Icon';
import { useReduceMotion } from './Motion';

const RAYS = Array.from({ length: 14 }, (_, i) => ({ angle: `${(i * 360) / 14}deg`, color: ['#62DDFB', '#FFB38A', '#FFFFFF'][i % 3], far: i % 2 ? 1.05 : 1.3 }));

export default function SuccessBurst({ size = 64, delay = 0 }) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const burst = useRef(new Animated.Value(reduce ? 1 : 0)).current;

  useEffect(() => {
    if (reduce) return undefined;
    const run = Animated.parallel([
      Animated.spring(pop, { toValue: 1, delay, useNativeDriver: true, speed: 9, bounciness: 15 }),
      Animated.timing(burst, { toValue: 1, delay: delay + 90, duration: 950, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    run.start();
    return () => run.stop();
  }, [reduce, pop, burst, delay]);

  const between = (inputRange, outputRange) => burst.interpolate({ inputRange, outputRange });
  const long = size * 0.3;
  return (
    <View style={[styles.box, { width: size * 1.5, height: size * 1.5 }]} accessible accessibilityLabel="Transfer sent">
      <Animated.View style={[styles.at, styles.ring, { width: size, height: size, borderRadius: size / 2, opacity: between([0, 0.2, 1], [0, 0.4, 0]), transform: [{ scale: between([0, 1], [0.8, 2.1]) }] }]} />
      {RAYS.map((ray) => (
        <Animated.View
          key={ray.angle}
          style={[styles.at, { width: 4, height: long, borderRadius: 2, backgroundColor: ray.color, opacity: between([0, 0.1, 0.55, 1], [0, 1, 1, 0]), transform: [{ rotate: ray.angle }, { translateY: between([0, 1], [-size * 0.35, -size * ray.far]) }, { scaleY: between([0, 0.35, 1], [0.2, 1, 0.3]) }] }]}
        />
      ))}
      <Animated.View style={[styles.check, { borderRadius: size, transform: [{ scale: pop }] }]}>
        <WIcon name="checkcircle" size={size} color="#1FBF6B" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  at: { position: 'absolute' },
  ring: { backgroundColor: '#FFFFFF' },
  check: { backgroundColor: '#FFFFFF' },
});
