// The transfer as a flight: a dollar coin leaves the US, turns into dalasi half way and lands in The Gambia.
import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../ui/Motion';
import { USFlag, GambiaFlag } from '../brand/Flags';
import { colors, fonts } from '../../theme';

const POINTS = Array.from({ length: 21 }, (_, i) => i / 20);
const TRAIL = [1, 2, 3, 4, 5, 6];

export default function MoneyFlight({ width, ms }) {
  const still = useReduceMotion();
  const at = useRef(new Animated.Value(still ? 1 : 0)).current;
  const flag = width * 0.15;
  const coin = width * 0.15;
  const arc = width * 0.36;
  const span = width - flag;

  useEffect(() => {
    const fly = Animated.timing(at, { toValue: 1, duration: still ? 0 : ms, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    fly.start();
    return () => fly.stop();
  }, [at, ms, still]);

  const show = (inputRange, outputRange) => at.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const along = (size, late = 0) => {
    const inputRange = POINTS.map((t) => t + late);
    return [
      { translateX: show(inputRange, POINTS.map((t) => flag / 2 + span * t - size / 2)) },
      { translateY: show(inputRange, POINTS.map((t) => coin / 2 + arc * (1 - 4 * t * (1 - t)) - size / 2)) },
    ];
  };
  const bottom = coin / 2 + arc;
  const face = [styles.face, { width: coin, height: coin, borderRadius: coin / 2 }];
  const sign = [styles.sign, { fontSize: coin * 0.5 }];

  return (
    <View style={{ width, height: bottom + flag / 2 }} accessible accessibilityLabel="Your money is on its way to The Gambia">
      <Svg width={width} height={bottom + 4} style={styles.at}>
        <Path d={`M${flag / 2} ${bottom}Q${width / 2} ${bottom - arc * 2} ${width - flag / 2} ${bottom}`} stroke="rgba(255,255,255,0.32)" strokeWidth={2.5} strokeDasharray="2 9" strokeLinecap="round" fill="none" />
      </Svg>
      <Animated.View style={[styles.at, styles.ring, { left: span, top: bottom - flag / 2, width: flag, height: flag, borderRadius: flag / 2, opacity: show([0.93, 0.95, 1], [0, 0.6, 0]), transform: [{ scale: show([0.93, 1], [1, 2.2]) }] }]} />
      <View style={[styles.at, { left: 0, top: bottom - flag / 2 }]}><USFlag size={flag} /></View>
      <Animated.View style={[styles.at, { left: span, top: bottom - flag / 2, transform: [{ scale: show([0.92, 0.96, 1], [1, 1.18, 1]) }] }]}><GambiaFlag size={flag} /></Animated.View>
      {TRAIL.map((n) => {
        const size = coin * (0.42 - n * 0.045);
        return <Animated.View key={n} style={[styles.at, styles.spark, { width: size, height: size, borderRadius: size, opacity: show([0.05, 0.15, 0.85, 0.95], [0, 0.95 - n * 0.12, 0.95 - n * 0.12, 0]), transform: along(size, n * 0.032) }]} />;
      })}
      <Animated.View style={[styles.at, { width: coin, height: coin, transform: [...along(coin), { scale: show([0, 0.08, 0.5, 0.92, 1], [0.3, 1, 1.25, 1, 0]) }, { perspective: 600 }, { rotateY: show([0.38, 0.62], ['0deg', '180deg']) }] }]}>
        <Animated.View style={[face, { opacity: show([0.499, 0.501], [1, 0]) }]}><Text allowFontScaling={false} style={sign}>$</Text></Animated.View>
        <Animated.View style={[face, styles.dalasi, { opacity: show([0.499, 0.501], [0, 1]) }]}><Text allowFontScaling={false} style={sign}>D</Text></Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  ring: { backgroundColor: colors.white },
  spark: { backgroundColor: '#62DDFB' },
  face: { position: 'absolute', backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  dalasi: { backgroundColor: '#FFD2B0', transform: [{ rotateY: '180deg' }] },
  sign: { fontFamily: fonts.bold, color: colors.blue, includeFontPadding: false },
});
