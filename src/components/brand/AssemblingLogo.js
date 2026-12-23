// The 2Rays logo in its four parts, each arriving from its own side and settling into place.
import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import remitLogo from '../../icons/remitLogo';

// White on blue, keeping the red arch.
const xml = remitLogo.replaceAll('#424CA7', '#FFFFFF').replace('id="word-2rays" fill="#E43B16"', 'id="word-2rays" fill="#FFFFFF"');
const [open] = xml.match(/<svg[^>]*>/);
const part = (id) => `${open}${xml.match(new RegExp(`<path id="${id}"[^>]*/>`))[0]}</svg>`;

const PARTS = [
  { id: 'arch', x: 0, y: -60, delay: 100 },
  { id: 'swoosh', x: -90, y: 30, delay: 260 },
  { id: 'word-2rays', x: 90, y: 0, delay: 480 },
  { id: 'word-remit', x: 0, y: 40, delay: 640 },
].map((p) => ({ ...p, xml: part(p.id) }));

export default function AssemblingLogo({ width = 180, still = false }) {
  const height = width * (889 / 800);
  const values = useRef(PARTS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (still) return undefined;
    const run = Animated.parallel(
      PARTS.map((p, i) => Animated.timing(values[i], { toValue: 1, delay: p.delay, duration: 620, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }))
    );
    run.start();
    return () => run.stop();
  }, [values, still]);

  return (
    <View style={{ width, height }} accessible accessibilityLabel="2Rays Remit">
      {PARTS.map((p, i) => {
        const at = (from, to) => values[i].interpolate({ inputRange: [0, 1], outputRange: [from, to] });
        const move = still ? null : { opacity: values[i], transform: [{ translateX: at(p.x, 0) }, { translateY: at(p.y, 0) }] };
        return (
          <Animated.View key={p.id} style={[StyleSheet.absoluteFill, move]}>
            <SvgXml xml={p.xml} width={width} height={height} />
          </Animated.View>
        );
      })}
    </View>
  );
}
