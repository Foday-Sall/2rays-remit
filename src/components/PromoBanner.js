// Promo banner (dashboard reference): light-blue gradient card,
// "Send money across borders" copy + "Learn more" pill, and a globe with
// orbit ring, Gambia & USA flag circles and a dashed flight trajectory.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PressableOpacity from './PressableOpacity';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Ellipse, Path, G } from 'react-native-svg';
import { USFlag, GambiaFlag } from './Flags';
import WIcon from './Icon';
import { colors, fonts } from '../theme';

export default function PromoBanner({ onPress }) {
  return (
    <View style={styles.shadow}>
      <LinearGradient
        colors={[colors.promoFrom, colors.promoTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.left}>
          <Text style={styles.heading}>Send money across borders</Text>
          <Text style={styles.subline}>Fast, clear, reliable transfers.</Text>
          <PressableOpacity
            style={styles.learnMore}
            activeOpacity={0.85}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel="Learn more about cross-border transfers"
          >
            <Text style={styles.learnMoreText}>Learn more</Text>
            <WIcon name="chevron" size={14} color="#FFFFFF" />
          </PressableOpacity>
        </View>

        {/* globe + orbit + dashed trajectory, flags at each end */}
        <View style={styles.illusWrap}>
          <Svg viewBox="0 0 130 108" width="130" height="108">
            <Ellipse cx="65" cy="54" rx="60" ry="34" stroke={colors.blue} strokeWidth="1.2" strokeDasharray="4 5" fill="none" opacity="0.45" />
            <G opacity="0.85">
              <Circle cx="65" cy="54" r="26" fill="#FFFFFF" opacity="0.9" />
              <Ellipse cx="65" cy="54" rx="26" ry="26" stroke="#9EC3F0" strokeWidth="1" fill="none" />
              <Ellipse cx="65" cy="54" rx="11" ry="26" stroke="#9EC3F0" strokeWidth="1" fill="none" />
              <Ellipse cx="65" cy="54" rx="26" ry="10" stroke="#9EC3F0" strokeWidth="1" fill="none" />
              <Path d="M39 54 h52" stroke="#9EC3F0" strokeWidth="1" />
            </G>
            {/* dashed flight path from Gambia circle to USA circle */}
            <Path
              d="M24 78 C 34 34, 86 20, 104 30"
              stroke={colors.blue}
              strokeWidth="1.8"
              strokeDasharray="5 6"
              fill="none"
              strokeLinecap="round"
              opacity="0.8"
            />
            <Path d="M99 24 l6 5 -8 2" stroke={colors.blue} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
          </Svg>
          <View style={styles.flagGm} pointerEvents="none">
            <GambiaFlag size={30} />
          </View>
          <View style={styles.flagUs} pointerEvents="none">
            <USFlag size={30} />
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: 24,
    shadowColor: '#9EC3F0',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  card: {
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },
  left: { flex: 1, paddingRight: 6 },
  heading: { fontFamily: fonts.bold, fontSize: 18, color: colors.blue, lineHeight: 23 },
  subline: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginTop: 4 },
  learnMore: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.blue,
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 14,
    marginTop: 10,
  },
  learnMoreText: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 13, marginRight: 2 },
  illusWrap: { width: 130, height: 108, position: 'relative' },
  flagGm: { position: 'absolute', left: 2, bottom: 12 },
  flagUs: { position: 'absolute', right: 2, top: 12 },
});
