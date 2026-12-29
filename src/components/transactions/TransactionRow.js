import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PressScale } from '../ui/Motion';
import { SvgXml } from 'react-native-svg';
import { colors, fonts } from '../../theme';
import { fmtGmd, fmtTxDate } from '../../utils/format';
import { txIconXml, isSquareIcon } from '../../utils/txIcons';
import { displayPhone } from '../../utils/phone';
import StatusBadge, { inProgress } from './StatusBadge';

const RAW_PHONE = /\+\d{8,15}/;
const prettyTitle = (title = '') => title.replace(RAW_PHONE, (n) => displayPhone(n));

const TEXT = colors.ink;


function amountLabel(tx) {
  const sign = tx.amount > 0 ? '+' : '-';
  if (tx.currency === 'USD') return `${sign}$${Math.abs(tx.amount).toFixed(2)}`;
  return `${sign}${fmtGmd(Math.abs(tx.amount))}`;
}

export default function TransactionRow({ tx, compact = false, onPress }) {
  const credit = tx.amount > 0;
  const label = amountLabel(tx);

  const body = (
    <View style={compact ? styles.rowCompact : styles.row}>
      {!compact && (
        <View style={[styles.circle, isSquareIcon(tx.type) && styles.square]}>
          <SvgXml xml={txIconXml(tx.type)} width={48} height={48} />
        </View>
      )}
      <View style={styles.mid}>
        <Text style={styles.title} numberOfLines={1}>{prettyTitle(tx.title)}</Text>
        <Text style={styles.date}>{fmtTxDate(tx.date)}</Text>
      </View>
      <View style={styles.end}>
        <Text style={[styles.amount, credit && styles.credit]}>{label}</Text>
        {/* the list only marks what is finished; the receipt shows the progress */}
        {inProgress(tx.status) ? null : <StatusBadge status={tx.status} size={15} />}
      </View>
    </View>
  );

  if (!onPress) return body;
  return (
    <PressScale onPress={onPress} scaleTo={0.98} ripple="#EAF0F8" accessibilityLabel={`View receipt: ${prettyTitle(tx.title)}, ${label}`}>
      {body}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  rowCompact: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, minHeight: 64 },
  circle: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  square: { borderRadius: 12 },
  mid: { flex: 1, marginRight: 12 },
  title: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: TEXT },
  date: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.grayBlue, marginTop: 2 },
  amount: { fontFamily: fonts.bold, fontSize: 16, color: TEXT, textAlign: 'right' },
  credit: { color: colors.positive },
  end: { alignItems: 'flex-end', gap: 5 },
});
