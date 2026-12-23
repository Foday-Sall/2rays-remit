// Money that rolls like a counter: each digit slides to its new value instead of blinking.
import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Easing } from 'react-native';
import { useReduceMotion } from './Motion';
import { colors, fonts } from '../../theme';

const DIGITS = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9';
const DIGIT_WIDTH = 0.63;

function Digit({ value, size, line, style, delay }) {
  const still = useReduceMotion();
  const at = useRef(new Animated.Value(still ? value : 0)).current;
  useEffect(() => {
    const roll = Animated.timing(at, { toValue: value, duration: still ? 0 : 520, delay: still ? 0 : delay, easing: Easing.bezier(0.2, 0.9, 0.2, 1), useNativeDriver: true });
    roll.start();
    return () => roll.stop();
  }, [value, at, still, delay]);
  const translateY = at.interpolate({ inputRange: [0, 9], outputRange: [0, -9 * line] });
  return (
    <View style={{ width: size * DIGIT_WIDTH, height: line, overflow: 'hidden' }}>
      <Animated.Text allowFontScaling={false} style={[style, { height: line * 10, textAlign: 'center', transform: [{ translateY }] }]}>{DIGITS}</Animated.Text>
    </View>
  );
}

// `maxWidth` shrinks long amounts so they always fit on one line.
export default function RollingNumber({ text, size = 40, maxWidth = Infinity, color = colors.ink, label }) {
  const fit = Math.min(size, maxWidth / (text.length * 0.58));
  const line = Math.round(fit * 1.2);
  const style = { fontFamily: fonts.bold, fontSize: fit, lineHeight: line, color, includeFontPadding: false };
  return (
    <View style={{ flexDirection: 'row' }} accessible accessibilityLabel={label || text}>
      {[...text].map((char, i) => {
        const place = text.length - i; // counted from the right, so the cents stay the cents as the amount grows
        return /\d/.test(char)
          ? <Digit key={place} value={Number(char)} size={fit} line={line} style={style} delay={i * 18} />
          : <Text key={place} allowFontScaling={false} style={[style, char === ' ' && { width: fit * 0.24 }]}>{char}</Text>;
      })}
    </View>
  );
}
