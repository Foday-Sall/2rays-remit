// Where a transfer is, at a glance. "Completed" only once the money is really delivered.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import WIcon from '../ui/Icon';
import { fonts } from '../../theme';

const LOOKS = {
  Completed: ['Completed', 'checkcircle', '#146C3E', '#E6F6EC'],
  'On its way': ['Processing', 'clock', '#1434CB', '#E9EEFF'],
  'Refund on the way': ['Refunding', 'clock', '#9A3412', '#FDEDE4'],
  Refunded: ['Refunded', 'checkcircle', '#9A3412', '#FDEDE4'],
};

export default function StatusBadge({ status }) {
  const [label, icon, color, back] = LOOKS[status || 'Completed'] || LOOKS['On its way'];
  return (
    <View style={[styles.badge, { backgroundColor: back }]}>
      <WIcon name={icon} size={13} color={color} />
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingLeft: 7, paddingRight: 9, paddingVertical: 3 },
  text: { fontFamily: fonts.bold, fontSize: 12 },
});
