// A month card: the selected day is one red square that glides from date to date.
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Platform, AccessibilityInfo } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '../../theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const ROW = 40;
const MIN_YEAR = 1900;
const native = Platform.OS !== 'web';

const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
const leadOf = (y, m) => (new Date(y, m, 1).getDay() + 6) % 7; // Monday first
const toYmd = (d) => ({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate() });
const stamp = ({ y, m, d }) => y * 10000 + m * 100 + d;

// The visitor's own date, moving on by itself after midnight.
function useToday() {
  const [today, setToday] = useState(() => toYmd(new Date()));
  useEffect(() => {
    const id = setInterval(() => {
      const now = toYmd(new Date());
      setToday((was) => (stamp(was) === stamp(now) ? was : now));
    }, 30000);
    return () => clearInterval(id);
  }, []);
  return today;
}

// 0 → 1 each time `key` changes. Only transform and opacity are animated from it.
function useEnter(key, still) {
  const value = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (still) return;
    value.setValue(0);
    Animated.spring(value, { toValue: 1, speed: 18, bounciness: 5, useNativeDriver: native }).start();
  }, [key, still, value]);
  return value;
}

function Digit({ char, still, style }) {
  const v = useEnter(char, still);
  return <Animated.Text style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{char}</Animated.Text>;
}

const Rolling = ({ value, still, style }) => (
  <View style={styles.digits}>
    {String(value).split('').map((char, i, all) => <Digit key={all.length - i} char={char} still={still} style={style} />)}
  </View>
);

const Arrow = ({ left, label, onPress }) => (
  <Pressable style={({ pressed }) => [styles.step, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <Svg width={14} height={14} viewBox="0 0 12 12">
      <Path d={left ? 'M7.5 3 4.5 6l3 3' : 'm4.5 3 3 3-3 3'} stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  </Pressable>
);

export default function CalendarCard({ defaultDate, startWithPicker, max, onChange }) {
  const today = useToday();
  const [date, setDate] = useState(() => toYmd(defaultDate || new Date()));
  const [picking, setPicking] = useState(startWithPicker ? 'months' : null); // null, 'months' or 'years'
  const [year, setYear] = useState(date.y);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState(null);
  const [still, setStill] = useState(false);
  const [tears, setTears] = useState(0);
  const dir = useRef(1);

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {}); }, []);

  const limit = max ? toYmd(max) : null;
  const allowed = (next) => next.y >= MIN_YEAR && (!limit || stamp(next) <= stamp(limit));
  const commit = (next) => {
    const to = allowed(next) ? next : next.y < MIN_YEAR ? { y: MIN_YEAR, m: 0, d: 1 } : limit;
    dir.current = stamp(to) >= stamp(date) ? 1 : -1;
    setDate(to);
    setHover(null);
    onChange?.(new Date(to.y, to.m, to.d));
  };
  const moveMonth = (y, m) => {
    const first = new Date(y, m, 1);
    const ny = first.getFullYear();
    const nm = first.getMonth();
    commit({ y: ny, m: nm, d: Math.min(date.d, daysIn(ny, nm)) });
  };
  const moveDays = (by) => commit(toYmd(new Date(date.y, date.m, date.d + by)));
  const tear = (by) => { setTears((n) => n + 1); setPicking(null); moveMonth(date.y, date.m + by); };
  const openPicker = () => { setYear(date.y); setPicking((now) => (now ? null : 'months')); };

  // Keyboard, on the web: arrows move a day or a week, Page Up and Down a month or a year.
  const onKey = useRef(null);
  onKey.current = (e) => {
    if (picking) {
      if (e.key === 'Escape') setPicking(null);
      else if (e.key === 'PageUp' || e.key === 'PageDown') setYear((y) => y + (e.key === 'PageUp' ? -1 : 1));
      else return;
    } else {
      const moves = {
        ArrowLeft: () => moveDays(-1), ArrowRight: () => moveDays(1), ArrowUp: () => moveDays(-7), ArrowDown: () => moveDays(7),
        PageUp: () => moveMonth(date.y, date.m - 1), PageDown: () => moveMonth(date.y, date.m + 1),
        Home: () => commit({ ...date, d: 1 }), End: () => commit({ ...date, d: daysIn(date.y, date.m) }),
      };
      if (!moves[e.key]) return;
      moves[e.key]();
    }
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const listen = (e) => onKey.current(e);
    window.addEventListener('keydown', listen, true);
    return () => window.removeEventListener('keydown', listen, true);
  }, []);

  const lead = leadOf(date.y, date.m);
  const total = daysIn(date.y, date.m);
  const cell = width / 7;
  const spot = (d) => ({ x: ((lead + d - 1) % 7) * cell, y: Math.floor((lead + d - 1) / 7) * ROW });

  // The red square glides to the chosen day on a spring.
  const glide = useRef(new Animated.ValueXY()).current;
  const placed = useRef(false);
  const target = spot(date.d);
  useEffect(() => {
    if (!cell) return;
    if (!placed.current || still) glide.setValue(target);
    else Animated.spring(glide, { toValue: target, speed: 16, bounciness: 6, useNativeDriver: native }).start();
    placed.current = true;
  }, [target.x, target.y, cell, still]); // eslint-disable-line react-hooks/exhaustive-deps

  const page = useEnter(`${date.y}-${date.m}`, still);
  const panel = useEnter(picking, still);
  const leaf = useEnter(tears, still || !tears);
  const slide = { opacity: page, transform: [{ translateX: page.interpolate({ inputRange: [0, 1], outputRange: [28 * dir.current, 0] }) }] };
  const pop = { opacity: panel, transform: [{ scale: panel.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] };
  const isToday = (d) => stamp({ y: date.y, m: date.m, d }) === stamp(today);
  const firstYear = year - (((year - MIN_YEAR) % 12) + 12) % 12;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.title}>
          <View accessible accessibilityLabel={`${MONTHS[date.m]} ${date.d}, ${date.y}`}><Rolling value={date.d} still={still} style={styles.day} /></View>
          <Pressable style={styles.monthBtn} onPress={openPicker} accessibilityRole="button" accessibilityLabel={picking ? 'Close the month and year picker' : 'Change month or year'}>
            <Animated.Text style={[styles.month, slide]}>{MONTHS[date.m]}</Animated.Text>
            <Rolling value={date.y} still={still} style={styles.year} />
            <Svg width={12} height={12} viewBox="0 0 12 12" style={picking ? styles.flip : null}>
              <Path d="m3 4.5 3 3 3-3" stroke={colors.grayBlue} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Pressable>
        </View>
        <Pressable
          style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
          onPress={() => tear(1)}
          onLongPress={() => tear(-1)}
          {...(Platform.OS === 'web' && { onContextMenu: (e) => { e.preventDefault(); tear(-1); } })}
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

      <View style={styles.body} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {picking ? (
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
                      if (years) { setYear(value); setPicking('months'); } else { moveMonth(year, i); setPicking(null); }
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
        ) : (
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
                    onPress={() => commit({ ...date, d })}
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
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: 28, padding: 18, borderWidth: 6, borderColor: colors.hairline },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { alignItems: 'flex-start' },
  digits: { flexDirection: 'row', overflow: 'hidden' },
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
  body: { height: ROW * 6 + 26 },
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
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  step: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  yearBig: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  pick: { width: '33.333%', height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pickOn: { backgroundColor: colors.brandRed },
  pickText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  pressed: { opacity: 0.6 },
});
