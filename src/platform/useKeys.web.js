// Lets a laptop keyboard drive the on-screen keypad: digits, dot, Backspace and Enter.
import { useEffect, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { sheetOpen } from './dom';

export default function useKeys({ onDigit, onDot, onBackspace, onEnter }) {
  const focused = useIsFocused(); // the screens underneath stay mounted and must not hear the keys
  const latest = useRef();
  latest.current = { onDigit, onDot, onBackspace, onEnter };
  useEffect(() => {
    if (!focused) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || sheetOpen() || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const on = latest.current;
      if (/^\d$/.test(e.key)) { if (!e.repeat) on.onDigit?.(e.key); }
      else if (e.key === '.') on.onDot?.();
      else if (e.key === 'Backspace') on.onBackspace?.();
      // Enter on a focused button already presses that button
      else if (e.key === 'Enter' && e.target === document.body) on.onEnter?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [focused]);
}
