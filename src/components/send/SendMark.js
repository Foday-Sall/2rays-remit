// One calm mark for a transfer: a turning circle while it sends, then a tick that draws itself.
import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../ui/Motion';

const TICK = 'M27 45l12 12 23-25';
const LENGTH = 52;
const AnimatedPath = Animated.createAnimatedComponent(Path);

export default function SendMark({ state, color, size = 88 }) {
  const still = useReduceMotion();
  const turn = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const draw = useRef(new Animated.Value(0)).current;
  const busy = state === 'busy';

  useEffect(() => {
    if (!busy) {
      if (still) { pop.setValue(1); draw.setValue(1); return undefined; }
      const done = Animated.sequence([
        Animated.spring(pop, { toValue: 1, speed: 14, bounciness: 9, useNativeDriver: false }),
        Animated.timing(draw, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      ]);
      done.start();
      return () => done.stop();
    }
    if (still) return undefined;
    const spin = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 850, easing: Easing.linear, useNativeDriver: false }));
    spin.start();
    return () => spin.stop();
  }, [busy, still, turn, pop, draw]);

  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={round} accessible accessibilityLabel={busy ? 'Sending' : state === 'failed' ? 'Not delivered' : 'Sent'}>
      {busy ? (
        <Animated.View style={[round, styles.ring, { borderTopColor: color, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]} />
      ) : (
        <Animated.View style={[round, { backgroundColor: color, transform: [{ scale: pop }] }]}>
          <Svg width={size} height={size} viewBox="0 0 88 88">
            {state === 'failed'
              ? <Path d="M44 26v22M44 61v1" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />
              : <AnimatedPath d={TICK} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={`${LENGTH} ${LENGTH}`} strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [LENGTH, 0] })} />}
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 6, borderColor: '#E8ECF5' },
});
