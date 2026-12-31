// The price, line by line, with the total last.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../../../src/theme';
import { Card } from './parts';

export default function Lines({ rows, total, style }) {
  return (
    <Card style={style}>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}</Text></View>
      ))}
      <View style={[styles.row, styles.last]}><Text style={styles.total}>You pay</Text><Text style={styles.total}>{total}</Text></View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9 },
  label: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  value: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  last: { borderTopWidth: 1, borderTopColor: colors.hairline, marginTop: 8, paddingTop: 18, paddingBottom: 0 },
  total: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
});
