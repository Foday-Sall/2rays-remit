// Brand card for the home screen — the 2Rays Remit counterpart of the big
// patterned card in the reference: sky-blue card, soft diagonal pattern on the
// sides, white panel in the middle with our logo (gently floating) and a
// one-line promise in plain words.
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import RemitLogo from './RemitLogo';
import { useReduceMotion } from './Motion';
import { fonts } from '../theme';

// Diagonal "pill" pattern, left and right of the centre panel (viewBox 320x150).
const PILLS = [];
for (let row = 0; row < 6; row += 1) {
  const shift = (row % 2) * 12;
  [8, 38, 68, 228, 258, 288].forEach((x) => {
    PILLS.push({ key: `${row}-${x}`, x: x + shift, y: 6 + row * 25 });
  });
}

export default function BrandCard({ style }) {
  const reduce = useReduceMotion();
  const float = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(reduce ? 1 : 0.94)).current;

  useEffect(() => {
    if (reduce) return undefined;
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 7 }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1600, useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, float, pop]);

  const logoY = float.interpolate({ inputRange: [0, 1], outputRange: [2, -4] });

  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale: pop }] }, style]}>
      <LinearGradient colors={['#38C3FF', '#19B2F7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice">
          {PILLS.map((p) => (
            <Rect
              key={p.key}
              x={p.x}
              y={p.y}
              width={22}
              height={9}
              rx={4.5}
              fill="#FFFFFF"
              fillOpacity={0.2}
              rotation={-38}
              origin={`${p.x + 11}, ${p.y + 4.5}`}
            />
          ))}
        </Svg>
        <View style={styles.panel} accessible accessibilityLabel="2Rays Remit. Send money to The Gambia.">
          <Animated.View style={{ transform: [{ translateY: logoY }] }}>
            <RemitLogo width={40} height={44} />
          </Animated.View>
          <View style={styles.copy}>
            <Text style={styles.title}>2Rays Remit</Text>
            <Text style={styles.sub}>Send money to The Gambia</Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    shadowColor: '#0B2CD8',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  card: {
    height: 112,
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderCurve: 'continuous',
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '78%',
  },
  copy: { marginLeft: 12, flexShrink: 1 },
  title: { fontFamily: fonts.bold, fontSize: 16, color: '#14275E' },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: '#46506B', marginTop: 2 },
});
