import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import BrandCard from '../../../src/components/brand/BrandCard';
import TransactionRow from '../../../src/components/transactions/TransactionRow';
import moneyPlane from '../../../src/icons/brand/moneyPlane';
import { PressScale } from '../../../src/components/ui/Motion';
import { USFlag, GambiaFlag } from '../../../src/components/brand/Flags';
import useHome from '../../../src/screens/home/useHome';
import { colors, fonts } from '../../../src/theme';
import ReceiveOn from './ReceiveOn';
import { WidePage, Columns, Card, useWide } from './parts';

export default function Home() {
  const nav = useNavigation();
  const { roomy } = useWide();
  const { recent, firstName, pricing, rateNote, send } = useHome();
  return (
    <WidePage>
      <Columns>
        <View>
          <BrandCard style={{ borderRadius: 28, padding: roomy ? 32 : 22 }}>
            <Text style={styles.hello}>{firstName ? `Hi ${firstName}` : 'Welcome'}</Text>
            <Text style={styles.label}>Today's rate</Text>
            <View style={styles.rate}>
              <USFlag size={roomy ? 26 : 22} />
              <Text style={[styles.rateText, !roomy && { fontSize: 27 }]}>$1 = D {pricing ? pricing.rate.toFixed(2) : '...'}</Text>
              <GambiaFlag size={roomy ? 26 : 22} />
            </View>
            {rateNote ? <Text style={styles.note}>{rateNote}</Text> : null}
            <PressScale onPress={send} accessibilityLabel="Send money" style={styles.send} scaleTo={0.97}>
              <SvgXml xml={moneyPlane} width={34} height={34} />
              <Text style={styles.sendText}>Send money</Text>
            </PressScale>
          </BrandCard>
          <ReceiveOn style={{ marginTop: 28 }} />
        </View>
        <Card>
          <View style={styles.head}>
            <Text style={styles.title}>Recent transfers</Text>
            {recent.length ? (
              <Pressable onPress={() => nav.navigate('History')} accessibilityRole="button" accessibilityLabel="See all transfers" style={styles.all}>
                <Text style={styles.allText}>See all</Text>
              </Pressable>
            ) : null}
          </View>
          {recent.length ? recent.map((tx, i) => (
            <View key={tx.id} style={i ? styles.line : null}>
              <TransactionRow tx={tx} compact onPress={() => nav.navigate('TransactionDetail', { transactionId: tx.id })} />
            </View>
          )) : <Text style={styles.empty}>No transfers yet. Tap "Send money" to send your first one.</Text>}
        </Card>
      </Columns>
    </WidePage>
  );
}

const styles = StyleSheet.create({
  hello: { fontFamily: fonts.regular, fontSize: 20, color: colors.white, marginBottom: 22 },
  label: { fontFamily: fonts.regular, fontSize: 15, color: colors.periwinkle },
  rate: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  rateText: { fontFamily: fonts.black, fontSize: 36, color: colors.white },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.periwinkle, marginTop: 6 },
  send: { marginTop: 28, height: 60, borderRadius: 30, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  sendText: { fontFamily: fonts.bold, fontSize: 18, color: colors.blue },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  all: { minHeight: 44, justifyContent: 'center', paddingLeft: 16 },
  allText: { fontFamily: fonts.bold, fontSize: 16, color: colors.blue },
  line: { borderTopWidth: 1, borderTopColor: colors.hairline },
  empty: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.gray, paddingVertical: 16 },
});
