// Compact exchange-rate pill for the home hero. One glance: US flag $1 = Gambia
// flag D rate, and the balance in dalasis underneath. The rate is public, so it
// always shows; the dalasi balance follows the "hide balance" toggle.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { USFlag, GambiaFlag } from './Flags';
import { fonts } from '../theme';

export default function RateCard({ rate, gmdText, style }) {
  return (
    <View
      style={[styles.card, style]}
      accessible
      accessibilityLabel={`Today's rate: 1 US dollar equals ${rate.toFixed(2)} Gambian dalasis. Your balance in dalasis: ${gmdText}`}
    >
      <View style={styles.rateRow}>
        <USFlag size={24} />
        <Text style={styles.rate}>$1</Text>
        <Text style={styles.equals}>=</Text>
        <GambiaFlag size={24} />
        <Text style={styles.rate}>D {rate.toFixed(2)}</Text>
      </View>
      <View style={styles.balRow}>
        <Text style={styles.caption}>In dalasis</Text>
        <Text style={styles.balance}>{gmdText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rate: { fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' },
  equals: { fontFamily: fonts.regular, fontSize: 16, color: '#D6D3FA' },
  balRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: '#D6D3FA' },
  balance: { fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' },
});
