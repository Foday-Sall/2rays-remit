import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import TransactionRow from '../../../src/components/transactions/TransactionRow';
import { useStore } from '../../../src/store';
import { byDay } from '../../../src/utils/byDay';
import { colors, fonts } from '../../../src/theme';
import { WidePage, Card } from './parts';

export default function History() {
  const nav = useNavigation();
  const groups = byDay(useStore().state.txs);
  return (
    <WidePage title="Activity" grey narrow={820}>
      {groups.length ? null : <Text style={styles.empty}>No transfers yet. The ones you send will be listed here.</Text>}
      {groups.map((group) => (
        <View key={group.label} style={styles.group}>
          <Text style={styles.day}>{group.label}</Text>
          <Card style={styles.card}>
            {group.items.map((tx, i) => (
              <View key={tx.id} style={i ? styles.line : null}>
                <TransactionRow tx={tx} onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
              </View>
            ))}
          </Card>
        </View>
      ))}
    </WidePage>
  );
}

const styles = StyleSheet.create({
  empty: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray, textAlign: 'center', paddingTop: 48 },
  group: { marginBottom: 24 },
  day: { fontFamily: fonts.bold, fontSize: 16, color: colors.grayBlue, marginBottom: 8, marginLeft: 6 },
  card: { paddingVertical: 4, paddingHorizontal: 10 },
  line: { borderTopWidth: 1, borderTopColor: colors.hairline },
});
