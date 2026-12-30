import React from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '../../theme';
import { daysIn, MONTHS } from './dates';
import { Rolling, useEnter } from './Rolling';

// The chosen day, the month button, and the little calendar that tears off to the next month.
export default function CalendarHead({ date, picking, still, tears, slide, onPick, onTear }) {
  const leaf = useEnter(tears, still || !tears);
  const total = daysIn(date.y, date.m);
  return (
    <>
      <View style={styles.head}>
        <View style={styles.title}>
          <View accessible accessibilityLabel={`${MONTHS[date.m]} ${date.d}, ${date.y}`}><Rolling value={date.d} still={still} style={styles.day} /></View>
          <Pressable style={styles.monthBtn} onPress={onPick} accessibilityRole="button" accessibilityLabel={picking ? 'Close the month and year picker' : 'Change month or year'}>
            <Animated.Text style={[styles.month, slide]}>{MONTHS[date.m]}</Animated.Text>
            <Rolling value={date.y} still={still} style={styles.year} />
            <Svg width={12} height={12} viewBox="0 0 12 12" style={picking ? styles.flip : null}>
              <Path d="m3 4.5 3 3 3-3" stroke={colors.grayBlue} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Pressable>
        </View>
        <Pressable
          style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
          onPress={() => onTear(1)}
          onLongPress={() => onTear(-1)}
          {...(Platform.OS === 'web' && { onContextMenu: (e) => { e.preventDefault(); onTear(-1); } })}
          accessibilityRole="button"
          accessibilityLabel="Next month. Hold for the previous month"
        >
          <View style={styles.iconTop} />
          <View style={styles.dots}>
            {Array.from({ length: 21 }, (_, i) => <View key={i} style={[styles.dot, i === (date.d - 1) % 21 && styles.dotOn]} />)}
          </View>
          {tears > 0 && !still ? (
            <Animated.View pointerEvents="none" style={[styles.leaf, { opacity: leaf.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: leaf.interpolate({ inputRange: [0, 1], outputRange: [0, -16] }) }, { rotateX: leaf.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '75deg'] }) }] }]} />
          ) : null}
        </Pressable>
      </View>

      <View style={styles.bar}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.seg}><View style={[styles.fill, { width: `${Math.max(0, Math.min(1, (date.d / total) * 4 - i)) * 100}%` }]} /></View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { alignItems: 'flex-start' },
  day: { fontFamily: fonts.black, fontSize: 48, lineHeight: 54, color: colors.ink },
  monthBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  month: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  year: { fontFamily: fonts.regular, fontSize: 17, color: colors.grayBlue },
  flip: { transform: [{ rotate: '180deg' }] },
  icon: { width: 52, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.hairline, backgroundColor: colors.white },
  iconTop: { height: 14, backgroundColor: colors.brandRed, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, padding: 6 },
  dot: { width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.brandRed },
  leaf: { position: 'absolute', top: 0, left: 0, right: 0, height: 30, backgroundColor: colors.brandRed, borderRadius: 12 },
  bar: { flexDirection: 'row', gap: 4, marginTop: 8, marginBottom: 14 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.hairline, overflow: 'hidden' },
  fill: { height: 5, backgroundColor: colors.brandRed },
  pressed: { opacity: 0.6 },
});
