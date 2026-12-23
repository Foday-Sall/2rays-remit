// A card cut from the intro's sky: brand blue with slow waves of light behind the content.
import React from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../ui/Motion';
import { swayBy, useSway } from './BrandScene';

const WAVES = [
  { d: 'M0 90C90 130 170 120 260 70S400 0 500 14V160H0Z', fill: 'rgba(62,139,255,0.55)', move: 26, turns: 1 },
  { d: 'M0 116C100 150 190 136 280 96S420 44 500 56V160H0Z', fill: 'rgba(98,221,251,0.28)', move: -20, turns: 2 },
];

export default function BrandCard({ children, style }) {
  useSway(!useReduceMotion());
  return (
    <LinearGradient colors={['#0C1F96', '#1434CB', '#1F5BFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, style]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {WAVES.map((wave, i) => (
          <Animated.View key={wave.d} style={[styles.wave, { transform: [{ translateX: swayBy(wave.move, wave.turns, i * 0.3) }] }]}>
            <Svg width="100%" height="100%" viewBox="0 0 500 160" preserveAspectRatio="none"><Path d={wave.d} fill={wave.fill} /></Svg>
          </Animated.View>
        ))}
      </View>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden', padding: 18 },
  wave: { position: 'absolute', left: -40, right: -40, top: '25%', bottom: 0 },
});
