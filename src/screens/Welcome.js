// Welcome (intro) screen — rebuilt to match the approved reference mockup
// (864x1152 design space). All geometry derives from the reference pixels
// and scales with device width: s(x) = x * width / 864, so the composition
// stays proportional on every Android phone. Fonts use the same scale with
// small readability floors.
import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Easing,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import RemitLogo from '../components/RemitLogo';
import TransferIllustration from '../components/TransferIllustration';
import { fonts } from '../theme';

const BG = '#FDFCF8'; // warm off-white measured from the reference
const HEADING = '#0C1A40'; // dark navy measured from the reference
const SUBTLE = '#49515C'; // gray/slate measured from the reference
const ROYAL = '#2033D8'; // primary button blue measured from the reference
const LINK = '#0A108A'; // login link indigo measured from the reference

function useEntrance(delay, distance = 14, duration = 480) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay, duration]);
  return {
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
  };
}

// Primary pill button with springy press feedback.
function StartButton({ label, onPress, styles }) {
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.96, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, speed: 26, bounciness: 7, useNativeDriver: true }).start();
  return (
    <Pressable
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Animated.View style={[styles.button, { transform: [{ scale }] }]}>
        <Text style={styles.buttonText}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function Welcome() {
  const nav = useNavigation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const S = useMemo(() => width / 864, [width]);
  const s = (v) => v * S;
  const F = (v, min) => Math.max(v * S, min == null ? 11 : min);

  const logo = useEntrance(60, -12, 520);
  const head = useEntrance(180, 16);
  const sub = useEntrance(280, 16);
  const cta = useEntrance(520, 18);
  const link = useEntrance(640, 10, 420);

  const dynamic = useMemo(
    () =>
      StyleSheet.create({
        top: { paddingTop: Math.max(insets.top, s(24)) + s(46) },
        logo: { width: s(210), height: s(233), alignSelf: 'center' },
        headline: {
          marginTop: s(42),
          fontFamily: fonts.black,
          fontSize: Math.max(F(41, 18), 18),
          lineHeight: s(50),
          color: HEADING,
          textAlign: 'center',
        },
        subWrap: { marginTop: s(12), paddingHorizontal: s(40) },
        sub: {
          fontFamily: fonts.regular,
          fontSize: F(21, 11.5),
          lineHeight: s(31),
          color: SUBTLE,
          textAlign: 'center',
        },
        art: { alignSelf: 'center', width: s(480) },
        button: {
          height: s(78),
          borderRadius: s(34),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: ROYAL,
          shadowColor: ROYAL,
          shadowOpacity: 0.3,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 10 },
          elevation: 6,
        },
        buttonText: { fontFamily: fonts.bold, fontSize: F(27, 13.5), color: '#FFFFFF' },
        login: { fontFamily: fonts.bold, fontSize: F(23, 12.5), color: LINK, textAlign: 'center' },
        loginHit: { marginTop: s(15), paddingVertical: 6, alignSelf: 'center' },
        footer: {
          paddingHorizontal: s(34),
          paddingTop: s(10),
          paddingBottom: Math.max(insets.bottom, 12) + s(18),
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [width, insets.top, insets.bottom]
  );

  return (
    <View style={styles.wrap}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      <Animated.View style={[styles.grow, dynamic.top, logo]}>
        <RemitLogo width={dynamic.logo.width} height={dynamic.logo.height} style={styles.logoSelf} />
      </Animated.View>
      <Animated.View style={head}>
        <Text style={dynamic.headline}>
          Fast, reliable transfers{`\n`}from the USA to The Gambia
        </Text>
      </Animated.View>
      <Animated.View style={[dynamic.subWrap, sub]}>
        <Text style={dynamic.sub}>
          Register with your US number, set a 4-digit PIN,{`\n`}and send dalasi straight to the
          people who matter.
        </Text>
      </Animated.View>
      {/* flexible breathing room — keeps the reference composition on 3:4
          screens and absorbs the extra height of taller phones */}
      <View style={{ flex: 1.2, minHeight: s(55) }} />
      <TransferIllustration s={s} style={dynamic.art} />
      <View style={{ flex: 1, minHeight: s(50) }} />
      <Animated.View style={[dynamic.footer, cta]}>
        <StartButton label="Get started" onPress={() => nav.navigate('Register')} styles={dynamic} />
        <Animated.View style={link}>
          <Pressable
            onPress={() => nav.navigate('Unlock')}
            accessibilityRole="button"
            accessibilityLabel="I already have an account"
            style={({ pressed }) => [dynamic.loginHit, pressed && styles.loginPressed]}
          >
            <Text style={dynamic.login}>I already have an account</Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: BG },
  grow: { flex: 1 },
  logoSelf: { alignSelf: 'center' },
  loginPressed: { opacity: 0.6 },
});
