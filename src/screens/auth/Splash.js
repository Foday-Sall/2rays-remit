// Splash: the logo assembles, then ribbons of light sweep in and carry it up to its place on the intro screen.
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import AssemblingLogo from '../../components/brand/AssemblingLogo';
import BrandScene, { useScene } from '../../components/brand/BrandScene';
import { useReduceMotion, useResponsive } from '../../components/ui/Motion';
import { useStore } from '../../store';
import { colors, fonts } from '../../theme';

const INTRO_MS = 1650;
const RETURNING_MS = 1300; // people who open the app every day wait less

export default function Splash() {
  const nav = useNavigation();
  const { state } = useStore();
  const { height, big } = useScene();
  const { ui } = useResponsive();
  const still = useReduceMotion();
  const [waited, setWaited] = useState(0);
  const tag = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const first = setTimeout(() => setWaited(1), still ? 500 : RETURNING_MS);
    const second = setTimeout(() => setWaited(2), still ? 700 : INTRO_MS);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [still]);

  const leaving = state.hydrated && !state.registered && waited === 2;

  useEffect(() => {
    if (state.hydrated && state.registered && waited > 0) nav.replace('Unlock');
  }, [state.hydrated, state.registered, waited, nav]);

  useEffect(() => {
    Animated.timing(tag, {
      toValue: leaving ? 0 : 1,
      delay: leaving || still ? 0 : 950,
      duration: leaving ? 180 : 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [tag, leaving, still]);

  return (
    <View style={styles.wrap}>
      <StatusBar style="light" />
      <BrandScene from="splash" to="compact" play={leaving} ms={1050} logoWidth={big} onDone={() => nav.replace('Welcome')}>
        <AssemblingLogo width={big} still={still} />
      </BrandScene>
      <Animated.Text style={[styles.tag, { top: height / 2 + big * 0.62, fontSize: 16 * ui, opacity: tag }]}>
        Send to Gambian wallets and banks
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.blue },
  tag: { position: 'absolute', left: 24, right: 24, textAlign: 'center', fontFamily: fonts.regular, color: colors.white, letterSpacing: 0.3 },
});
