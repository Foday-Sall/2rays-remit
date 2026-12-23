import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useOnline from '../../hooks/useOnline';
import { useStore } from '../../store';
import { refreshPricing, usePricing, timeLabel } from '../../services/pricing';
import { colors, fonts } from '../../theme';

const SHOW_MS = 4000;
const BACKGROUNDS = { offline: colors.ink, slow: colors.grayBlue, back: '#1E8E5A' };

// Announces a change in the connection for a few seconds, then slides away. It never stays on screen:
// what stays is the quiet note next to the rate and the disabled Pay button.
export default function NetworkBanner() {
  const online = useOnline();
  const { state } = useStore();
  const signedIn = !!state.auth;
  const { updatedAt, slow } = usePricing();
  const top = useSafeAreaInsets().top;
  const [note, setNote] = useState(null);
  const slide = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!signedIn) return;
    let next = null;
    if (!online) {
      const rates = updatedAt ? `Rates are from ${timeLabel(updatedAt)} and may have changed.` : 'Connect to see current rates.';
      next = { kind: 'offline', text: `You're offline. ${rates}` };
    } else if (wasOffline.current) {
      refreshPricing();
      next = { kind: 'back', text: "You're back online. Updating rates..." };
    } else if (slow) {
      next = { kind: 'slow', text: 'Slow connection. Still updating rates...' };
    }
    wasOffline.current = !online;
    if (!next) return;

    clearTimeout(timer.current);
    setNote(next);
    Animated.timing(slide, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    timer.current = setTimeout(() => {
      Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start(() => setNote(null));
    }, SHOW_MS);
  }, [online, slow, signedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => clearTimeout(timer.current), []);

  if (!note || !signedIn) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { paddingTop: top + 6, backgroundColor: BACKGROUNDS[note.kind], opacity: slide,
        transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }] }]}
    >
      <Text style={styles.text}>{note.text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, paddingHorizontal: 16, paddingBottom: 8 },
  text: { fontFamily: fonts.bold, fontSize: 14, color: colors.white, textAlign: 'center' },
});
