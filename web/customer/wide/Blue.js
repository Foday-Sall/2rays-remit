// The blue half of the sign-in page, with the same waves as the phone.
import React from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { LinearGradient as Fill } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { NIGHT, RIBBONS, swayBy, useSway } from '../../../src/components/brand/BrandScene';
import { USFlag, GambiaFlag } from '../../../src/components/brand/Flags';
import RemitLogo from '../../../src/components/brand/RemitLogo';
import useReduceMotion from '../../../src/hooks/useReduceMotion';
import { colors, fonts } from '../../../src/theme';

function Place({ Flag, label, name, shades, style }) {
  return (
    <Fill colors={shades} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.place, style]}>
      <View style={styles.flag}><Flag size={42} /></View>
      <View><Text style={styles.label}>{label}</Text><Text style={styles.name}>{name}</Text></View>
    </Fill>
  );
}

export default function Blue({ laptop }) {
  useSway(!useReduceMotion());
  return (
    <View style={[styles.blue, { padding: laptop ? 56 : 32 }]}>
      <View style={styles.waves} pointerEvents="none">
        {RIBBONS.map((ribbon, i) => (
          <Animated.View key={ribbon.d} style={[styles.ribbon, { top: i * 22, transform: [{ translateX: swayBy(24, i % 2 ? 1 : 2, i * 0.17) }] }]}>
            <Svg width="100%" height="240" viewBox="0 0 1000 240" preserveAspectRatio="none">
              <Defs><LinearGradient id={`side${i}`}><Stop offset="0.1" stopColor={ribbon.from} /><Stop offset="0.9" stopColor={ribbon.to} /></LinearGradient></Defs>
              <Path d={ribbon.d} fill={`url(#side${i})`} />
            </Svg>
          </Animated.View>
        ))}
        <View style={styles.night} />
      </View>
      <RemitLogo width={laptop ? 84 : 68} onDark />
      <Text style={[styles.title, laptop ? styles.titleBig : null]}>SEND MONEY HOME TO THE GAMBIA</Text>
      <Text style={[styles.text, laptop ? styles.textBig : null]}>From the USA to the people who matter, in minutes.</Text>
      <View style={styles.places}>
        <Place Flag={USFlag} label="Send from" name="USA" shades={['#14235C', '#1E3A78']} />
        <Place Flag={GambiaFlag} label="Receive in" name="The Gambia" shades={['#2D7BE8', '#1FB3EA']} style={styles.to} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  blue: { flex: 1.1, backgroundColor: colors.blue, overflow: 'hidden' },
  waves: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '46%' },
  ribbon: { position: 'absolute', left: '-20%', right: '-20%' },
  night: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 300, backgroundColor: NIGHT },
  title: { marginTop: 36, maxWidth: 620, fontFamily: fonts.black, fontSize: 36, lineHeight: 38, letterSpacing: -0.5, color: colors.white },
  titleBig: { fontSize: 54, lineHeight: 56 },
  text: { marginTop: 16, fontFamily: fonts.regular, fontSize: 17, lineHeight: 25, color: '#DCE6FF' },
  textBig: { fontSize: 20, lineHeight: 29 },
  places: { marginTop: 48, gap: 20, maxWidth: 560 },
  place: { width: '66%', minWidth: 230, flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 20, paddingVertical: 20, paddingHorizontal: 22, shadowColor: NIGHT, shadowOpacity: 0.35, shadowRadius: 26, shadowOffset: { width: 0, height: 12 } },
  to: { alignSelf: 'flex-end' },
  flag: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.regular, fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  name: { fontFamily: fonts.bold, fontSize: 21, color: colors.white, marginTop: 2 },
});
