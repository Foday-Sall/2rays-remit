// History: all transactions grouped by day (Today / Yesterday / date).
import React from 'react';
import ScreenHeader from '../../components/ui/ScreenHeader';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import PressableOpacity from '../../components/ui/PressableOpacity';
import { useNavigation } from '@react-navigation/native';
import { Page, FadeIn } from '../../components/ui/Motion';
import WIcon from '../../components/ui/Icon';
import TransactionRow from '../../components/transactions/TransactionRow';
import { useStore } from '../../store';
import { colors, fonts } from '../../theme';
import { dayLabel } from '../../utils/format';

export default function History() {
  const nav = useNavigation();
  const { state } = useStore();

  const groups = [];
  state.txs.forEach((tx) => {
    const label = dayLabel(tx.date);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(tx);
    else groups.push({ label, items: [tx] });
  });

  return (
    <Page edges={['top', 'right', 'bottom', 'left']} bg={colors.bg}>
      <ScreenHeader title="Activity" style={styles.header} />
      <FadeIn style={{ flex: 1 }}><ScrollView contentContainerStyle={styles.scroll}>
        {groups.length ? null : <Text style={styles.empty}>No transfers yet. The ones you send will be listed here.</Text>}
        {groups.map((g) => (
          <View key={g.label} style={styles.group}>
            <Text style={styles.groupLabel}>{g.label}</Text>
            <View style={styles.card}>
              {g.items.map((tx, i) => (
                <View key={tx.id}>
                  <TransactionRow tx={tx} onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
                  {i < g.items.length - 1 ? <View style={styles.hairline} /> : null}
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView></FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  empty: { fontFamily: fonts.regular, color: colors.gray, fontSize: 16, lineHeight: 24, textAlign: 'center', paddingTop: 48 },
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 10, marginBottom: 8 },
  back: { marginRight: 12 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  scroll: { paddingHorizontal: 16, paddingBottom: 24 },
  group: { marginTop: 12 },
  groupLabel: { fontFamily: fonts.bold, fontSize: 16, color: colors.grayBlue, marginBottom: 8, marginLeft: 6 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: 'hidden',
  },
  hairline: { height: 1, backgroundColor: colors.hairline, marginLeft: 76 },
});
