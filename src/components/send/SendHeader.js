// Top of every send step: title, and the money's route from the US to The Gambia.
// It sits in the same place on each step, so the plane seems to fly on as the page changes.
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import ScreenHeader from '../ui/ScreenHeader';
import WIcon from '../ui/Icon';
import { useReduceMotion, useResponsive } from '../ui/Motion';
import { USFlag, GambiaFlag } from '../brand/Flags';
import { colors } from '../../theme';

const STEPS = ['Recipient', 'How they get it', 'Amount', 'Review and pay'];
const PLANE = 30;
const spot = (step) => step / (STEPS.length + 1); // the last stretch is flown on the sending screen

export default function SendHeader({ title, step }) {
  const still = useReduceMotion();
  const { isTablet, isShort, ui } = useResponsive();
  const [track, setTrack] = useState(0);
  const at = useRef(new Animated.Value(spot(still ? step : step - 1))).current;
  const flag = isTablet ? 26 * ui : 24;

  useEffect(() => {
    const fly = Animated.timing(at, { toValue: spot(step), duration: still ? 0 : 900, delay: still ? 0 : 160, easing: Easing.bezier(0.5, 0, 0.1, 1), useNativeDriver: true });
    fly.start();
    return () => fly.stop();
  }, [at, step, still]);

  const lift = at.interpolate({ inputRange: [spot(step - 1), (spot(step - 1) + spot(step)) / 2, spot(step)], outputRange: [0, -7, 0], extrapolate: 'clamp' });
  return (
    <View style={styles.wrap}>
      <ScreenHeader title={title} style={isShort && styles.tight} />
      <View style={styles.route} accessible accessibilityLabel={`Step ${step} of ${STEPS.length}: ${STEPS[step - 1]}`}>
        <USFlag size={flag} />
        <View style={styles.track} onLayout={(e) => setTrack(e.nativeEvent.layout.width)}>
          <View style={styles.line} />
          <Animated.View style={[styles.line, styles.flown, { transform: [{ scaleX: at }] }]} />
          {track ? (
            <Animated.View style={[styles.plane, { transform: [{ translateX: at.interpolate({ inputRange: [0, 1], outputRange: [-PLANE / 2, track - PLANE / 2] }) }, { translateY: lift }] }]}>
              <View style={styles.right}><WIcon name="airplane" size={16} color={colors.white} /></View>
            </Animated.View>
          ) : null}
        </View>
        <GambiaFlag size={flag} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20 },
  tight: { paddingTop: 0 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, marginBottom: 6 },
  track: { flex: 1, height: PLANE, justifyContent: 'center' },
  line: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, backgroundColor: colors.hairline },
  flown: { backgroundColor: colors.blue, transformOrigin: 'left center' },
  plane: { position: 'absolute', left: 0, width: PLANE, height: PLANE, borderRadius: PLANE / 2, backgroundColor: colors.blue, borderWidth: 3, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  right: { transform: [{ rotate: '45deg' }] },
});
