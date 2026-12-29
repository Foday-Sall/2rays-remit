// Where a transfer is: a small square mark and one word. "Completed" only once the money is really delivered.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { colors, fonts } from '../../theme';

const TICK = <Path d="M5 10.5l3.4 3.4L15 7" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
const CLOCK = (
  <>
    <Circle cx={10} cy={10} r={5.4} stroke="#FFFFFF" strokeWidth={1.8} fill="none" />
    <Path d="M10 7v3.2l2.2 1.4" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>
);
const BACK = <Path d="M8 6.5L5 9.5l3 3M5.5 9.5H12a3 3 0 010 6h-1.5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />;

const LOOKS = {
  Completed: ['Completed', '#12A150', TICK],
  'On its way': ['In progress', '#E8930C', CLOCK],
  'Refund on the way': ['Refunding', '#C2410C', CLOCK],
  Refunded: ['Refunded', '#C2410C', BACK],
};

export const inProgress = (status) => !!status && !['Completed', 'Refunded', 'Refund on the way'].includes(status);

export default function StatusBadge({ status, size = 18 }) {
  const [label, color, mark] = LOOKS[status || 'Completed'] || LOOKS['On its way'];
  return (
    <View style={styles.row}>
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Rect width={20} height={20} rx={5.5} fill={color} />
        {mark}
      </Svg>
      <Text style={[styles.text, { fontSize: size > 16 ? 14 : 12.5 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { fontFamily: fonts.regular, color: colors.gray },
});
