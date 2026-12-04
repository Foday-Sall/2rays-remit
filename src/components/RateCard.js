// Exchange-rate card shown at the top of the home screen. Plain words, big
// numbers: today's rate in one glance (US flag $1 = Gambia flag D rate) and the
// balance in dalasis underneath. Honours the "hide balance" toggle; the rate
// itself is public, so it is always visible.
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
      <Text style={styles.kicker}>Today's rate</Text>
      <View style={styles.rateRow}>
        <View style={styles.side}>
          <USFlag size={34} />
          <Text style={styles.big}>$1</Text>
        </View>
        <Text style={styles.equals}>=</Text>
        <View style={styles.side}>
          <GambiaFlag size={34} />
          <Text style={styles.big}>D {rate.toFixed(2)}</Text>
        </View>
      </View>
      <View style={styles.divider} />
      <View style={styles.balRow}>
        <Text style={styles.balLabel}>Your money in dalasis</Text>
        <Text style={styles.balValue}>{gmdText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  kicker: { fontFamily: fonts.bold, fontSize: 15, color: '#E4E1FB', textAlign: 'center' },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  side: { flexDirection: 'row', alignItems: 'center' },
  big: { fontFamily: fonts.black, fontSize: 24, color: '#FFFFFF', marginLeft: 8 },
  equals: { fontFamily: fonts.bold, fontSize: 24, color: '#E4E1FB', marginHorizontal: 12 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.22)', marginVertical: 12 },
  balRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balLabel: { fontFamily: fonts.regular, fontSize: 16, color: '#E4E1FB', flexShrink: 1, marginRight: 8 },
  balValue: { fontFamily: fonts.bold, fontSize: 18, color: '#FFFFFF' },
});
