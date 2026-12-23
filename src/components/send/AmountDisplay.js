// The big dollar amount: every typed digit springs in, and the whole amount shakes when it is over the limit.
import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet } from 'react-native';
import { useReduceMotion } from '../ui/Motion';
import { colors, fonts } from '../../theme';

function Char({ children, style }) {
  const still = useReduceMotion();
  const pop = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, speed: 22, bounciness: 11, useNativeDriver: true }).start();
  }, [pop]);
  const translateY = pop.interpolate({ inputRange: [0, 1], outputRange: [22, 0] });
  const opacity = pop.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' });
  return <Animated.Text allowFontScaling={false} style={[style, { opacity, transform: [{ translateY }, { scale: pop }] }]}>{children}</Animated.Text>;
}

export default function AmountDisplay({ value, size, maxWidth, shakes }) {
  const still = useReduceMotion();
  const shake = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  const text = value || '0';
  const fit = Math.min(size, maxWidth / ((text.length + 1) * 0.62));
  const style = [styles.text, { fontSize: fit, lineHeight: Math.round(size * 1.15) }, !value && styles.empty];

  useEffect(() => {
    if (!shakes || still) return;
    shake.setValue(0);
    Animated.timing(shake, { toValue: 1, duration: 380, useNativeDriver: true }).start();
  }, [shakes, still, shake]);

  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(blink, { toValue: 0, duration: 120, delay: 480, useNativeDriver: true }),
      Animated.timing(blink, { toValue: 1, duration: 120, delay: 380, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [blink, still]);

  const translateX = shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -12, 10, -7, 4, 0] });
  return (
    <Animated.View style={[styles.row, { height: Math.round(size * 1.15), transform: [{ translateX }] }]} accessible accessibilityLabel={`Amount: ${text} US dollars`} accessibilityLiveRegion="polite">
      <Animated.Text allowFontScaling={false} style={style}>$</Animated.Text>
      {[...text].map((char, i) => <Char key={`${i}${char}${value ? '' : 'empty'}`} style={style}>{char}</Char>)}
      <View><Animated.View style={[styles.cursor, { height: fit * 0.8, opacity: blink }]} /></View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  text: { fontFamily: fonts.bold, color: colors.ink, includeFontPadding: false },
  empty: { color: '#B4BDD2' },
  cursor: { width: 3, borderRadius: 2, marginLeft: 5, backgroundColor: colors.cyan },
});
