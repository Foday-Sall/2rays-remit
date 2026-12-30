import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';

export default function Row({ label, value, sub, children }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValueWrap}>
        {children || <Text style={styles.rowValue} selectable>{value}</Text>}
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 14, gap: 16 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink, flexShrink: 0 },
  rowValueWrap: { flex: 1, alignItems: 'flex-end' },
  rowValue: { fontFamily: fonts.regular, fontSize: 15, color: colors.gray, textAlign: 'right' },
  rowSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 2 },
});
