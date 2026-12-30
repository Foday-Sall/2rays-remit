import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from 'react-native';
import CalendarHead from '../calendar/CalendarHead';
import { daysIn, MIN_YEAR, stamp, toYmd } from '../calendar/dates';
import MonthGrid, { BODY_HEIGHT } from '../calendar/MonthGrid';
import MonthPicker from '../calendar/MonthPicker';
import { useEnter } from '../calendar/Rolling';
import useToday from '../calendar/useToday';
import { colors } from '../../theme';

export default function CalendarCard({ defaultDate, startWithPicker, max, onChange }) {
  const today = useToday();
  const [date, setDate] = useState(() => toYmd(defaultDate || new Date()));
  const [picking, setPicking] = useState(startWithPicker ? 'months' : null); // null, 'months' or 'years'
  const [year, setYear] = useState(date.y);
  const [width, setWidth] = useState(0);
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

  // On the web: arrows move a day or a week, Page Up and Down a month or a year.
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

  // Kept here, so the square stays in place while the month picker is open.
  const glide = useRef(new Animated.ValueXY()).current;
  const placed = useRef(false);
  const page = useEnter(`${date.y}-${date.m}`, still);
  const panel = useEnter(picking, still);
  const slide = { opacity: page, transform: [{ translateX: page.interpolate({ inputRange: [0, 1], outputRange: [28 * dir.current, 0] }) }] };
  const pop = { opacity: panel, transform: [{ scale: panel.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] };

  return (
    <View style={styles.card}>
      <CalendarHead date={date} picking={picking} still={still} tears={tears} slide={slide} onPick={openPicker} onTear={tear} />
      <View style={styles.body} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {picking ? (
          <MonthPicker
            date={date} today={today} limit={limit} year={year} setYear={setYear} picking={picking} setPicking={setPicking} still={still} pop={pop}
            onMonth={(m) => { moveMonth(year, m); setPicking(null); }}
          />
        ) : (
          <MonthGrid date={date} today={today} allowed={allowed} width={width} still={still} slide={slide} pop={pop} glide={glide} placed={placed} onDay={(d) => commit({ ...date, d })} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: 28, padding: 18, borderWidth: 6, borderColor: colors.hairline },
  body: { height: BODY_HEIGHT },
});
