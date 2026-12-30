import React, { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import useReduceMotion from '../../hooks/useReduceMotion';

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
