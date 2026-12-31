// Every way the family can get the money, with its name.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import ProviderLogo from '../../../src/components/brand/ProviderLogo';
import bankIcon from '../../../src/icons/banks/bankAccount';
import cashPickup from '../../../src/icons/payout/cashPickup';
import { WALLETS } from '../../../src/utils/providers';
import { colors, fonts } from '../../../src/theme';

const WAYS = [...WALLETS.map((w) => ({ ...w, name: w.name.replace(' Wallet', '') })), { id: 'bank', name: 'Bank', svg: bankIcon }, { id: 'cash', name: 'Cash pickup', svg: cashPickup }];

export default function ReceiveOn({ size = 48, names = true, style }) {
  return (
    <View style={style}>
      <Text style={styles.label}>They can receive on</Text>
      <View style={styles.row}>
        {WAYS.map((way) => (
          <View key={way.id} style={[styles.way, names && styles.named]}>
            <ProviderLogo xml={way.svg} size={size} radius={size * 0.3} fit={!!way.fit} />
            {names ? <Text style={styles.name}>{way.name}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.gray, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  way: { alignItems: 'center' },
  named: { width: 62 },
  name: { fontFamily: fonts.regular, fontSize: 12, color: colors.gray, marginTop: 6, textAlign: 'center' },
});
