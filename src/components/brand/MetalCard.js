/*
From Uiverse.io by mihocsaszilard - https://uiverse.io/mihocsaszilard/rare-fox-73
MIT License, Copyright (c) mihocsaszilard (Mihocsa Szilard)
*/
// Brushed-metal card adapted to React Native: same layers and colours, with the hover tilt and
// light sweep playing on a loop (phones have no hover). Brand text swapped for 2Rays; the chip
// is drawn as vectors instead of the source's embedded PNG.
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Defs, Pattern, Rect, LinearGradient, Stop, Path } from 'react-native-svg';
import { LinearGradient as Gradient } from 'expo-linear-gradient';
import { useReduceMotion } from '../ui/Motion';

const W = 317;
const H = 200;

function Stripes({ id, dark, light }) {
  return (
    <Pattern id={id} width="4" height="10" patternUnits="userSpaceOnUse">
      <Rect width="4" height="10" fill={light} />
      <Rect width="2" height="10" fill={dark} />
    </Pattern>
  );
}

// Gold contact chip (vector stand-in for the source's embedded PNG).
function Chip({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 50 50" style={{ position: 'absolute', top: '27.5%', left: '8.25%' }}>
      <Defs>
        <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#f5ce85" />
          <Stop offset="0.5" stopColor="#c9a464" />
          <Stop offset="1" stopColor="#97793f" />
        </LinearGradient>
      </Defs>
      <Rect x="5" y="9" width="40" height="32" rx="6" fill="url(#gold)" stroke="#7a5f2c" strokeWidth="1" />
      <Path d="M5 20H17M5 30H17M33 20H45M33 30H45M17 9V41M33 9V41M17 25H33" stroke="#7a5f2c" strokeWidth="1.2" fill="none" />
    </Svg>
  );
}

export default function MetalCard({ width = 300, title = '2Rays', tier = 'SEND HOME' }) {
  const k = width / W;
  const reduce = useReduceMotion();
  const tilt = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) return undefined;
    const ease = Easing.inOut(Easing.sin);
    const tiltLoop = Animated.loop(Animated.sequence([
      Animated.timing(tilt, { toValue: 1, duration: 2200, easing: ease, useNativeDriver: true }),
      Animated.timing(tilt, { toValue: 0, duration: 2200, easing: ease, useNativeDriver: true }),
    ]));
    // CSS keyframes: sweep across in the first 20% of 4s, then rest.
    const sweepLoop = Animated.loop(Animated.sequence([
      Animated.timing(sweep, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: true }),
      Animated.delay(3200),
      Animated.timing(sweep, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    tiltLoop.start();
    sweepLoop.start();
    return () => { tiltLoop.stop(); sweepLoop.stop(); };
  }, [tilt, sweep, reduce]);

  const motion = {
    transform: [
      { perspective: 800 },
      { rotateY: tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '10deg'] }) },
      { rotateZ: tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '1deg'] }) },
      { scale: tilt.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) },
    ],
  };
  const shine = {
    transform: [
      { translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-width * 1.2, width * 1.2] }) },
      { rotate: '25deg' },
    ],
  };
  const s = (v) => v * k;
  const etched = { textShadowColor: '#333', textShadowOffset: { width: -1, height: -1 }, textShadowRadius: 0.1 };

  return (
    <Animated.View style={[{ width, height: H * k, borderRadius: s(16), overflow: 'hidden' }, motion]}>
      <Svg width={width} height={H * k} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <Stripes id="outer" dark="#777" light="#999" />
          <Stripes id="inner" dark="#555" light="#aaa" />
          <LinearGradient id="gloss" x1="0" y1="0" x2="1" y2="0.6">
            <Stop offset="0.12" stopColor="#000" stopOpacity="0.33" />
            <Stop offset="0.27" stopColor="#fff" stopOpacity="0.33" />
            <Stop offset="0.31" stopColor="#fff" stopOpacity="0.33" />
            <Stop offset="0.52" stopColor="#000" stopOpacity="0.33" />
          </LinearGradient>
          <LinearGradient id="edge" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#030303" stopOpacity="0.5" />
            <Stop offset="0.22" stopColor="#000" stopOpacity="0" />
            <Stop offset="0.73" stopColor="#000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.5" />
          </LinearGradient>
        </Defs>
        <Rect width={W} height={H} rx="16" fill="url(#outer)" opacity="0.8" />
        <Rect width={W} height={H} rx="16" fill="url(#edge)" />
        <Rect x="1" y="1" width={W - 2} height={H - 2} rx="13.6" fill="none" stroke="#bbb" />
        <Rect x="4.5" y="4" width={W - 9} height={H - 8} rx="9.6" fill="url(#inner)" stroke="#aaa" />
        <Rect x="3.5" y="3" width={W - 9} height={H - 8} rx="9.6" fill="none" stroke="#ddd" opacity="0.7" />
        <Rect width={W} height={H} rx="16" fill="url(#gloss)" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { margin: s(4.5) }]}>
        <Text style={[styles.text, etched, { top: s(8), left: s(12), fontSize: s(24) }]}>{title}</Text>
        <Text style={[styles.text, etched, styles.tier, { top: s(4), right: s(14), fontSize: s(11) }]}>{tier}</Text>
        <Chip size={s(40)} />
        <View style={[styles.circle, { width: s(40), height: s(40), right: s(32), bottom: s(20) }]}>
          <Gradient colors={['rgba(75,75,75,0.25)', 'rgba(121,121,121,1)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </View>
        <View style={[styles.circle, { width: s(40), height: s(40), right: s(8), bottom: s(20) }]}>
          <Gradient colors={['rgba(75,75,75,0.25)', 'rgba(121,121,121,1)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </View>
      </View>
      <Animated.View pointerEvents="none" style={[styles.shine, { width: width * 0.35, height: H * k * 3, top: -H * k }, shine]}>
        <Gradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  text: { position: 'absolute', color: '#fff', opacity: 0.95, fontFamily: 'Trebuchet MS' },
  tier: { color: 'rgba(255,255,255,0.9)', letterSpacing: 0.5 },
  circle: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: '#bbb', overflow: 'hidden' },
  shine: { position: 'absolute', left: 0 },
});
