import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';
import { daysIn, leadOf, MONTHS, stamp } from './dates';
import { native } from './Rolling';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const ROW = 40;
export const BODY_HEIGHT = ROW * 6 + 26;

// The days of one month. The red square glides to the chosen day.
export default function MonthGrid({ date, today, allowed, width, still, slide, pop, glide, placed, onDay }) {
  const [hover, setHover] = useState(null);
  useEffect(() => setHover(null), [date]);

  const lead = leadOf(date.y, date.m);
  const total = daysIn(date.y, date.m);
  const cell = width / 7;
  const spot = (d) => ({ x: ((lead + d - 1) % 7) * cell, y: Math.floor((lead + d - 1) / 7) * ROW });

  const target = spot(date.d);
  useEffect(() => {
    if (!cell) return;
    if (!placed.current || still) glide.setValue(target);
    else Animated.spring(glide, { toValue: target, speed: 16, bounciness: 6, useNativeDriver: native }).start();
    placed.current = true;
  }, [target.x, target.y, cell, still]);

  const isToday = (d) => stamp({ y: date.y, m: date.m, d }) === stamp(today);

  return (
    <Animated.View style={pop}>
      <View style={styles.week}>{DAYS.map((d, i) => <Text key={i} style={styles.weekDay}>{d}</Text>)}</View>
      <Animated.View style={[styles.grid, slide]}>
        {cell ? <Animated.View pointerEvents="none" style={[styles.selected, { width: cell, transform: glide.getTranslateTransform() }]}><View style={styles.selectedSquare} /></Animated.View> : null}
        {hover && hover !== date.d && cell ? <View pointerEvents="none" style={[styles.selected, { width: cell, left: spot(hover).x, top: spot(hover).y }]}><View style={styles.hover} /></View> : null}
        {Array.from({ length: lead }, (_, i) => <View key={`b${i}`} style={styles.cell} />)}
        {Array.from({ length: total }, (_, i) => {
          const d = i + 1;
          const off = !allowed({ y: date.y, m: date.m, d });
          return (
            <Pressable
              key={d}
              style={styles.cell}
              disabled={off}
              onPress={() => onDay(d)}
              onHoverIn={() => setHover(d)}
              onHoverOut={() => setHover(null)}
              accessibilityRole="button"
              accessibilityLabel={`${MONTHS[date.m]} ${d}${isToday(d) ? ', today' : ''}`}
              accessibilityState={{ selected: d === date.d, disabled: off }}
            >
              <Text style={[styles.num, isToday(d) && styles.today, d === date.d && styles.onText, off && styles.offText]}>{d}</Text>
            </Pressable>
          );
        })}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', height: 26 },
  weekDay: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 12, color: colors.grayBlue },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.2857%', height: ROW, alignItems: 'center', justifyContent: 'center' },
  selected: { position: 'absolute', left: 0, top: 0, height: ROW, alignItems: 'center', justifyContent: 'center' },
  selectedSquare: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.brandRed },
  hover: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.hairline },
  num: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink },
  today: { fontFamily: fonts.black, color: colors.brandRed },
  onText: { fontFamily: fonts.bold, color: colors.white },
  offText: { opacity: 0.3 },
});
