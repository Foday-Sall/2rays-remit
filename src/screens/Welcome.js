// Welcome (intro) screen — rebuilt to match the approved reference mockup
// (864x1152 design space) with phone-first type scaling: headline, button and
// login link keep readable sizes on every device (small Android phones get
// clamped-up minimums; tablets scale up), so the composition never renders
// tiny text. Entrance animations + springy press feedback keep it alive.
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
  // Phone-first type scale: proportional to width but with generous floors
  // so small phones never render tiny text, and caps for tablets.
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const headlineSize = clamp(width * 0.053, 22, 46);
  const subSize = clamp(width * 0.034, 13.5, 20);
  const buttonH = clamp(width * 0.14, 58, 88);
  const buttonTextSize = clamp(width * 0.043, 16, 25);
  const loginSize = clamp(width * 0.037, 14.5, 23);
  const logoW = clamp(width * 0.26, 150, 240);

  const logo = useEntrance(60, -12, 520);
  const head = useEntrance(180, 16);
  const sub = useEntrance(280, 16);
  const cta = useEntrance(520, 18);
  const link = useEntrance(640, 10, 420);

  const dynamic = useMemo(
    () =>
      StyleSheet.create({
        top: { paddingTop: Math.max(insets.top, s(24)) + s(24), paddingBottom: 20 },
        logo: { width: logoW, height: logoW * (233 / 210), alignSelf: 'center' },
        headline: {
          marginTop: Math.max(s(36), 36),
          fontFamily: fonts.black,
          fontSize: headlineSize,
          lineHeight: Math.round(headlineSize * 1.22),
          color: HEADING,
          textAlign: 'center',
        },
        subWrap: { marginTop: s(12), paddingHorizontal: s(40), alignSelf: 'center', maxWidth: 560 },
        sub: {
          fontFamily: fonts.regular,
          fontSize: subSize,
          lineHeight: Math.round(subSize * 1.42),
          color: SUBTLE,
          textAlign: 'center',
        },
        art: { alignSelf: 'center', width: Math.min(width * 0.62, 380) },
        button: {
          height: buttonH,
          borderRadius: Math.round(buttonH / 2.3),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: ROYAL,
          shadowColor: ROYAL,
          shadowOpacity: 0.3,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 10 },
          elevation: 6,
        },
        buttonText: { fontFamily: fonts.bold, fontSize: buttonTextSize, color: '#FFFFFF' },
        login: { fontFamily: fonts.bold, fontSize: loginSize, color: LINK, textAlign: 'center' },
        loginHit: { marginTop: s(15), paddingVertical: 10, alignSelf: 'center' },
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
        <Text style={dynamic.headline} adjustsFontSizeToFit minimumFontScale={0.85} numberOfLines={2}>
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
