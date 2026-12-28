// The living background behind splash, intro, sign-in and legal name: ribbons of light, the logo and a white sheet.
// Every screen draws the same scene, so moving between them looks like one continuous motion.
import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { useAppWindow } from '../../platform/window';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient as Fill } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useReduceMotion } from '../ui/Motion';
import RemitLogo from './RemitLogo';
import { scenePoses } from './scenePoses';
import { colors } from '../../theme';

export const NIGHT = '#0A1658';
const RIBBON_HEIGHT = 240;
const SHEET_CURVE = 34;
const glide = Easing.bezier(0.6, 0, 0.12, 1);

// Curves meet on the left and fan out to the right, like rays. Each covers the one before it.
const RIBBONS = [
  { d: 'M0 118C150 176 330 182 500 138S800 6 1000 14V240H0Z', from: '#0C1F96', to: '#2450F0' },
  { d: 'M0 114C160 178 340 184 510 146S810 34 1000 40V240H0Z', from: '#1B49E6', to: '#3E8BFF' },
  { d: 'M0 110C170 178 350 186 520 152S820 60 1000 64V240H0Z', from: '#2C7BFF', to: '#62DDFB' },
  { d: 'M0 106C180 178 360 188 530 158S830 86 1000 88V240H0Z', from: '#8C7BFF', to: '#FFB38A' },
  { d: 'M0 101C190 176 370 188 540 162S840 104 1000 104V240H0Z', from: NIGHT, to: NIGHT },
];

// One clock for all screens: the ribbons never jump when the page changes.
const clock = new Animated.Value(0);
let watchers = 0;
let copies = 0;
let loop = null;
export function useSway(on) {
  useEffect(() => {
    if (!on) return undefined;
    watchers += 1;
    if (!loop) {
      loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    }
    return () => {
      watchers -= 1;
      if (watchers > 0) return;
      loop.stop();
      loop = null;
    };
  }, [on]);
}

const STEPS = Array.from({ length: 25 }, (_, i) => i / 24);
export const swayBy = (size, turns, phase) =>
  clock.interpolate({ inputRange: STEPS, outputRange: STEPS.map((t) => size * (Math.sin((t * turns + phase) * 2 * Math.PI))) });

export function useScene() {
  const { width, height } = useAppWindow();
  const { top } = useSafeAreaInsets();
  return { width, height, ...scenePoses({ width, height, top }) };
}

function Ribbon({ index, copy, ribbon, start, end, progress, width, height, unit }) {
  const between = (a, b) => progress.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const wide = width * 1.6;
  const fill = wide + width * 2;
  const tall = RIBBON_HEIGHT * unit;
  const id = `ribbon${index}-${copy}`;
  return (
    <Animated.View
      style={[
        styles.ribbon,
        {
          width: wide,
          left: (width - wide) / 2,
          transform: [
            { translateY: between(start.ribbon(index), end.ribbon(index)) },
            { translateX: swayBy(width * 0.05, index % 2 ? 1 : 2, index * 0.17) },
            { translateY: swayBy(3.5 * unit, 1, index * 0.23) },
            { rotate: between(`${start.tilt}deg`, `${end.tilt}deg`) },
            { scaleY: between(start.tall, end.tall) },
          ],
        },
      ]}
    >
      <Svg width={wide} height={tall} viewBox="0 0 1000 240" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0.1" stopColor={ribbon.from} />
            <Stop offset="0.9" stopColor={ribbon.to} />
          </LinearGradient>
        </Defs>
        <Path d={ribbon.d} fill={`url(#${id})`} />
      </Svg>
      {/* keeps the space under a ribbon filled while it sweeps across the screen */}
      <Fill
        colors={[ribbon.from, ribbon.to]}
        locations={[(width + wide * 0.1) / fill, (width + wide * 0.9) / fill]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ height: height * 1.4, marginTop: -4, marginHorizontal: -width }}
      />
    </Animated.View>
  );
}

export default function BrandScene({ from = 'compact', to = 'compact', play = true, sway = play, ms = 900, onDone, logoWidth, children }) {
  const scene = useScene();
  const { width, height, unit, logo, logoTop } = scene;
  const still = useReduceMotion();
  const copy = useRef(null);
  if (copy.current === null) copy.current = copies++; // gradient names must be unique on a web page
  const start = scene[from];
  const end = scene[to];
  const parts = useRef([...RIBBONS, 'sheet', 'logo'].map(() => new Animated.Value(from === to ? 1 : 0))).current;
  const done = useRef(onDone);
  done.current = onDone;
  useSway(sway && !still);

  useEffect(() => {
    if (from === to) return undefined;
    if (!play) {
      parts.forEach((p) => p.setValue(0));
      return undefined;
    }
    const stagger = from === 'splash' ? 75 : 28;
    const run = Animated.parallel(
      parts.map((p, i) =>
        Animated.timing(p, {
          toValue: 1,
          duration: still ? 0 : ms,
          delay: still || i === RIBBONS.length + 1 ? 0 : Math.min(i, RIBBONS.length) * stagger,
          easing: glide,
          useNativeDriver: true,
        })
      )
    );
    run.start(({ finished }) => finished && done.current?.());
    return () => run.stop();
  }, [from, to, play, ms, still, parts]);

  const sheet = parts[RIBBONS.length];
  const mark = parts[RIBBONS.length + 1];
  const move = (value, key) => value.interpolate({ inputRange: [0, 1], outputRange: [start[key], end[key]] });
  const curve = SHEET_CURVE * unit;
  // drawn at its largest size and scaled down, so it is sharp everywhere
  const drawn = logoWidth || logo;
  const markTop = logoTop + ((logo - drawn) * 1.11) / 2;
  const markScale = mark.interpolate({ inputRange: [0, 1], outputRange: [(start.logoScale * logo) / drawn, (end.logoScale * logo) / drawn] });

  return (
    <View style={styles.scene} pointerEvents="none">
      {RIBBONS.map((ribbon, i) => (
        <Ribbon key={ribbon.d} index={i} copy={copy.current} ribbon={ribbon} start={start} end={end} progress={parts[i]} width={width} height={height} unit={unit} />
      ))}
      <Animated.View style={[styles.sheet, { height: height * 1.2, transform: [{ translateY: move(sheet, 'sheet') }] }]}>
        <Svg width={width} height={curve} viewBox="0 0 390 34" preserveAspectRatio="none" style={{ marginTop: -curve + 1 }}>
          <Path d="M0 34V26C70 30 130 26 200 16S330 0 390 4V34Z" fill={colors.white} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.logo, { top: markTop, transform: [{ translateY: move(mark, 'logoY') }, { scale: markScale }] }]}>
        {children || <RemitLogo width={logo} height={logo * 1.11} onDark />}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: colors.blue, overflow: 'hidden' },
  ribbon: { position: 'absolute', top: 0, transformOrigin: 'center top' },
  sheet: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.white },
  logo: { position: 'absolute', alignSelf: 'center' },
});
