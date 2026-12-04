// Shared layout + motion primitives.
// - useResponsive: live window size (updates on rotation, split-screen and
//   foldables), a gentle size scale for phone widths, and tablet detection.
// - Page: safe area on all four edges + a centred column capped at
//   MAX_CONTENT_WIDTH, so wide phones and tablets don't stretch rows.
// - FadeIn / StaggerIn: subtle fade + 8px rise on mount, staggered per item.
// - PressScale: tiny spring squeeze on press.
// Motion is skipped when the OS "reduce motion" setting is on.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, AccessibilityInfo, Pressable, View, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

export const MAX_CONTENT_WIDTH = 480;
const BASE_WIDTH = 390; // reference phone width in dp

export function useResponsive() {
  const { width, height, fontScale } = useWindowDimensions();
  const scale = Math.min(1.15, Math.max(0.88, width / BASE_WIDTH));
  return {
    width,
    height,
    fontScale,
    isTablet: Math.min(width, height) >= 600,
    contentWidth: Math.min(width - 40, MAX_CONTENT_WIDTH),
    // Scale a design size (dp) to this screen, clamped so it never gets silly.
    size: (n) => Math.round(n * scale),
  };
}

export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => mounted && setReduce(!!v));
    return () => {
      mounted = false;
    };
  }, []);
  return reduce;
}

export function Page({ children, edges = ['top', 'right', 'bottom', 'left'], bg = colors.bg }) {
  return (
    <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: bg }]}>
      <View style={styles.column}>{children}</View>
    </SafeAreaView>
  );
}

export function FadeIn({ children, delay = 0, style }) {
  const reduce = useReduceMotion();
  const progress = useRef(new Animated.Value(reduce ? 1 : 0)).current;

  useEffect(() => {
    if (reduce) return;
    Animated.timing(progress, { toValue: 1, duration: 320, delay, useNativeDriver: true }).start();
  }, [progress, delay, reduce]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  return <Animated.View style={[{ opacity: progress, transform: [{ translateY }] }, style]}>{children}</Animated.View>;
}

// Fades in each child one after another (step ms apart).
export function StaggerIn({ children, step = 70, start = 0 }) {
  return React.Children.map(children, (child, i) =>
    child ? (
      <FadeIn delay={start + i * step} key={i}>
        {child}
      </FadeIn>
    ) : null
  );
}

export function PressScale({ onPress, children, style, accessibilityLabel, accessibilityRole = 'button', scaleTo = 0.98 }) {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  const springTo = (value) => {
    if (reduce) return;
    Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => springTo(scaleTo)}
      onPressOut={() => springTo(1)}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 8 },
});
