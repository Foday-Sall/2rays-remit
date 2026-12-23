// Pressable that dims while pressed — the modern replacement for
// TouchableOpacity (kept as one tiny wrapper so every tap target feels the same).
import React from 'react';
import { Pressable } from 'react-native';

export default function PressableOpacity({ style, activeOpacity = 0.7, children, ...rest }) {
  return (
    <Pressable
      {...rest}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        state.pressed && !rest.disabled ? { opacity: activeOpacity } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}
