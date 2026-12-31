// Who gets the money and where, on a pale row or on the blue card.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import WIcon from '../../../src/components/ui/Icon';
import ProviderLogo from '../../../src/components/brand/ProviderLogo';
import { BANK_LOGOS } from '../../../src/utils/providers';
import { colors, fonts } from '../../../src/theme';

export default function Recipient({ wallet, bank, name, sub, size = 48, onBlue = false, style }) {
  const logo = wallet?.svg || (bank && BANK_LOGOS[bank.svg]);
  return (
    <View style={[styles.row, !onBlue && styles.pale, style]}>
      {logo ? <ProviderLogo xml={logo} size={size} radius={size * 0.3} fit={wallet ? !!wallet.fit : true} /> : <WIcon name="person" size={size * 0.6} color={onBlue ? colors.white : colors.blue} />}
      <View style={styles.words}>
        <Text style={[styles.name, onBlue && styles.white, onBlue && { fontSize: 20 }]} numberOfLines={1}>{name}</Text>
        <Text style={[styles.sub, onBlue && styles.white]} numberOfLines={1}>{sub}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pale: { backgroundColor: colors.bg, borderRadius: 20, padding: 14 },
  words: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray, marginTop: 2 },
  white: { color: colors.white },
});
