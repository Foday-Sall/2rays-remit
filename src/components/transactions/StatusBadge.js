// What happened to a transfer, in the words money apps use, each with its own solid icon:
// Completed, Pending, Failed or Refunded. "Completed" only once the money has really arrived.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Defs, LinearGradient, Stop, Ellipse } from 'react-native-svg';
import { colors, fonts } from '../../theme';

const stroke = (d, width = 2.8) => <Path d={d} stroke="#FFFFFF" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;

// label, light shade, dark shade, drawing
const DONE = ['Completed', '#35C97C', '#0B7A45', stroke('M7.5 12.4l3.2 3.2 6-6.4')];
const PENDING = ['Pending', '#FFC043', '#C97405', (
  <>
    <Path d="M8 6.5h8M8 17.5h8" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
    <Path d="M8.8 7.2c0 3 2 3.6 3.2 4.8-1.2 1.2-3.2 1.8-3.2 4.8h6.4c0-3-2-3.6-3.2-4.8 1.2-1.2 3.2-1.8 3.2-4.8z" fill="#FFFFFF" />
  </>
)];
const FAILED = ['Failed', '#FF6B6B', '#B91C1C', stroke('M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2')];
const REFUNDED = ['Refunded', '#6F8CFF', '#1434CB', stroke('M9.6 6.8L6.8 9.6l2.8 2.8M7.2 9.6h6.2a3.8 3.8 0 010 7.6H10.8', 2.3)];

// The names are the ones services/transfers.js gives. A failed transfer is being refunded.
const LOOKS = { Completed: DONE, 'On its way': PENDING, 'Refund on the way': FAILED, Refunded: REFUNDED };

export default function StatusBadge({ status, size = 22 }) {
  const [label, light, dark, drawing] = LOOKS[status || 'Completed'] || PENDING;
  const id = `status-${label}`;
  return (
    <View style={styles.row}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={light} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        <Circle cx={12} cy={12} r={11} fill={`url(#${id})`} />
        <Ellipse cx={12} cy={6} rx={7} ry={3.6} fill="#FFFFFF" opacity={0.22} />
        {drawing}
      </Svg>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  text: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
});
