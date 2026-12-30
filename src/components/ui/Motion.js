import React, { useEffect, useRef, useState } from 'react';
import { Animated, AccessibilityInfo, Pressable, View, StyleSheet } from 'react-native';
import { useAppWindow } from '../../platform/window';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';

export const MAX_CONTENT_WIDTH = 480;
const BASE_WIDTH = 390;
const BASE_HEIGHT = 800;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function useResponsive() {
  const { width, height, fontScale } = useAppWindow();
  const shortSide = Math.min(width, height);
  const isLandscape = width > height;
  const isTablet = shortSide >= 600;
  const isShort = height < 700;
  const widthScale = clamp(width / BASE_WIDTH, 0.88, 1.15);
  const heightScale = clamp(height / BASE_HEIGHT, 0.8, 1.1);
  // Text and controls grow with the screen: gently on phones, more on tablets.
  const ui = isTablet ? clamp(Math.min(width / 600, height / 900), 1.15, 1.45) : clamp(Math.min(width / 390, height / 844), 0.9, 1.1);
  return {
    ui,
    width,
    height,
    fontScale,
    isTablet,
    isLandscape,
    isShort,
    compact: isShort || isLandscape,
    contentWidth: Math.min(width - 40, MAX_CONTENT_WIDTH),
    size: (n) => Math.round(n * widthScale),
    vsize: (n) => Math.round(n * heightScale),
  };
}

let reduceMotionCache = false;
const reduceMotionSubscribers = new Set();
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => {
  reduceMotionCache = !!v;
  reduceMotionSubscribers.forEach((fn) => fn(reduceMotionCache));
});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => {
  reduceMotionCache = !!v;
  reduceMotionSubscribers.forEach((fn) => fn(reduceMotionCache));
});

export function useReduceMotion() {
  const [reduce, setReduce] = useState(reduceMotionCache);
  useEffect(() => {
    reduceMotionSubscribers.add(setReduce);
    setReduce(reduceMotionCache);
    return () => {
      reduceMotionSubscribers.delete(setReduce);
    };
  }, []);
  return reduce;
}

export function Page({ children, edges = ['top', 'right', 'bottom', 'left'], bg = colors.bg }) {
  const { isTablet } = useResponsive();
  return (
    <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: bg }]}>
      <View style={[styles.column, isTablet && styles.wide]}>{children}</View>
    </SafeAreaView>
  );
}

export function FadeIn({ children, delay = 0, style }) {
  const reduce = useReduceMotion();
  const progress = useRef(new Animated.Value(reduce ? 1 : 0)).current;

  useEffect(() => {
    if (reduce) {
      progress.setValue(1);
      return undefined;
    }
    const anim = Animated.timing(progress, { toValue: 1, duration: 320, delay, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [progress, delay, reduce]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  return <Animated.View style={[{ opacity: progress, transform: [{ translateY }] }, style]}>{children}</Animated.View>;
}

export function StaggerIn({ children, step = 70, start = 0 }) {
  return React.Children.map(children, (child, i) =>
    child ? (
      <FadeIn delay={start + i * step} key={i}>
        {child}
      </FadeIn>
    ) : null
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressScale({
  onPress,
  children,
  style,
  scaleTo = 0.96,
  ripple,
  disabled,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
  'aria-checked': checked,
}) {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  const springTo = (toValue) => {
    if (reduce) return;
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 50, bounciness: toValue === 1 ? 8 : 0 }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => springTo(scaleTo)}
      onPressOut={() => springTo(1)}
      unstable_pressDelay={60}
      android_ripple={ripple ? { color: ripple } : undefined}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState ?? (disabled ? { disabled: true } : undefined)}
      aria-checked={checked}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 8 },
  wide: { maxWidth: 600 },
});
