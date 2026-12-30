import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '../../theme';
import { MIN_YEAR, MONTHS } from './dates';
import { Rolling } from './Rolling';

const Arrow = ({ left, label, onPress }) => (
  <Pressable style={({ pressed }) => [styles.step, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <Svg width={14} height={14} viewBox="0 0 12 12">
      <Path d={left ? 'M7.5 3 4.5 6l3 3' : 'm4.5 3 3 3-3 3'} stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  </Pressable>
);

// Twelve months of one year, or twelve years to choose from.
export default function MonthPicker({ date, today, limit, year, setYear, picking, setPicking, onMonth, still, pop }) {
  const firstYear = year - (((year - MIN_YEAR) % 12) + 12) % 12;
  return (
    <Animated.View style={pop}>
      <View style={styles.yearRow}>
        <Arrow left label={picking === 'years' ? 'Earlier years' : 'Previous year'} onPress={() => setYear((y) => Math.max(MIN_YEAR, y - (picking === 'years' ? 12 : 1)))} />
        <Pressable onPress={() => setPicking(picking === 'years' ? 'months' : 'years')} accessibilityRole="button" accessibilityLabel={`Year ${year}. Choose another year`}>
          {picking === 'years' ? <Text style={styles.yearBig}>{firstYear} – {firstYear + 11}</Text> : <Rolling value={year} still={still} style={styles.yearBig} />}
        </Pressable>
        <Arrow label={picking === 'years' ? 'Later years' : 'Next year'} onPress={() => setYear((y) => Math.min(limit?.y || 2100, y + (picking === 'years' ? 12 : 1)))} />
      </View>
      <View style={styles.wrap}>
        {Array.from({ length: 12 }, (_, i) => {
          const years = picking === 'years';
          const value = years ? firstYear + i : i;
          const on = years ? value === year : year === date.y && i === date.m;
          const off = !!limit && (years ? value > limit.y : year * 100 + i > limit.y * 100 + limit.m);
          const now = years ? value === today.y : year === today.y && i === today.m;
          return (
            <Pressable
              key={value}
              style={({ pressed }) => [styles.pick, on && styles.pickOn, pressed && styles.pressed]}
              disabled={off}
              onPress={() => {
                if (years) { setYear(value); setPicking('months'); } else onMonth(i);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: off }}
            >
              <Text style={[styles.pickText, now && styles.today, on && styles.onText, off && styles.offText]}>{years ? value : MONTHS[i].slice(0, 3)}</Text>
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  step: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  yearBig: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  pick: { width: '33.333%', height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pickOn: { backgroundColor: colors.brandRed },
  pickText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  today: { fontFamily: fonts.black, color: colors.brandRed },
  onText: { fontFamily: fonts.bold, color: colors.white },
  offText: { opacity: 0.3 },
  pressed: { opacity: 0.6 },
});
