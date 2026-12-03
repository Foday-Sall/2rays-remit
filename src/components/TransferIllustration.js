// TransferIllustration — the complete intro artwork from the approved
// reference: the supplied arrows/coins/sparkles SVG merged with the
// "Send from USA" and "Receive in The Gambia" cards and their circular
// flags. Design space is 480x260 units of the 864px-wide reference; the
// caller passes `s()` (design-unit -> dp scale) so the composition stays
// proportional on every device.
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import transferArt from '../lib/custom/transfer_arrows_coins_stars';
import usaFlagXml from '../lib/custom/usa_icon';
import gambiaFlagXmlRaw from '../lib/custom/gambia_flag';
import { fonts } from '../theme';

// The supplied Gambia flag is rectangular (150x100). Clip it to a circle so
// it matches the circular flag badges of the reference artwork.
const gambiaInner = gambiaFlagXmlRaw
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '');
const gambiaFlagXml =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
  '<defs><clipPath id="gambiaCircleClip"><circle cx="50" cy="50" r="50"/></clipPath></defs>' +
  '<g clip-path="url(#gambiaCircleClip)"><g transform="translate(-25 0)">' +
  gambiaInner +
  '</g></g></svg>';

function FlagBadge({ xml, size }) {
  return (
    <View style={[styles.flagRing, { width: size, height: size, borderRadius: size / 2 }]}>
      <SvgXml xml={xml} width={size * 0.8} height={size * 0.8} />
    </View>
  );
}

// One country card: colored pill with flag badge + label + bold title.
function CountryCard({ xml, label, title, labelColor, gradient, layout, metrics, anim }) {
  return (
    <Animated.View
      style={[
        styles.card,
        layout,
        {
          borderRadius: metrics.radius,
          opacity: anim.opacity,
          transform: [{ translateX: anim.x }],
        },
      ]}
    >
      <LinearGradient
        start={gradient.start}
        end={gradient.end}
        colors={gradient.colors}
        style={[styles.cardFill, { borderRadius: metrics.radius }]}
      >
        <FlagBadge xml={xml} size={metrics.flagSize} />
        <View style={[styles.cardCopy, { marginLeft: metrics.flagSize * 0.3 }]}>
          <Text
            style={[
              styles.cardLabel,
              { color: labelColor, fontSize: metrics.labelSize, lineHeight: metrics.labelSize * 1.25 },
            ]}
          >
            {label}
          </Text>
          <Text
            style={[
              styles.cardTitle,
              { fontSize: metrics.titleSize, lineHeight: metrics.titleSize * 1.16 },
            ]}
          >
            {title}
          </Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

export default function TransferIllustration({ s, style }) {
  const pop = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const usa = useRef(new Animated.Value(0)).current;
  const gam = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(pop, {
      toValue: 1,
      duration: 520,
      delay: 360,
      easing: Easing.out(Easing.back(1.35)),
      useNativeDriver: true,
    }).start();
    Animated.parallel([
      Animated.timing(usa, { toValue: 1, duration: 460, delay: 560, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(gam, { toValue: 1, duration: 460, delay: 660, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [pop, bob, usa, gam]);

  const bobY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -s(4)] });
  const popScale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] });

  // Card metrics (reference 864px space, scaled).
  const metrics = {
    flagSize: s(50),
    labelSize: Math.max(s(19), 10.5),
    titleSize: Math.max(s(27), 14),
    radius: s(22),
  };

  const usaX = usa.interpolate({ inputRange: [0, 1], outputRange: [-s(18), 0] });
  const gamX = gam.interpolate({ inputRange: [0, 1], outputRange: [s(18), 0] });

  return (
    <View
      style={[{ width: '100%', aspectRatio: 480 / 260 }, style]}
      accessibilityLabel="Send money from the USA to The Gambia"
      accessible
    >
      <Animated.View
        style={{
          flex: 1,
          opacity: pop,
          transform: [{ scale: popScale }, { translateY: bobY }],
        }}
      >
        <SvgXml xml={transferArt} width="100%" height="100%" />
        <CountryCard
          xml={usaFlagXml}
          label="Send from"
          title="USA"
          labelColor="#A9B7D3"
          gradient={{ colors: ['#15294F', '#1F3870'], start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }}
          layout={{
            position: 'absolute',
            left: '0.833%',
            top: '5.769%',
            width: '66.458%',
            height: '35.769%',
          }}
          metrics={metrics}
          anim={{ opacity: usa, x: usaX }}
        />
        <CountryCard
          xml={gambiaFlagXml}
          label="Receive in"
          title="The Gambia"
          labelColor="rgba(255,255,255,0.88)"
          gradient={{ colors: ['#2C7BE5', '#1EB2E6'], start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } }}
          layout={{
            position: 'absolute',
            left: '33.333%',
            top: '53.846%',
            width: '66.667%',
            height: '37.692%',
          }}
          metrics={metrics}
          anim={{ opacity: gam, x: gamX }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowColor: '#0D1B3D',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 9 },
    elevation: 7,
  },
  cardFill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: '5.6%',
  },
  flagRing: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: {
    justifyContent: 'center',
  },
  cardLabel: {
    fontFamily: fonts.regular,
  },
  cardTitle: {
    fontFamily: fonts.bold,
    color: '#FFFFFF',
  },
});
