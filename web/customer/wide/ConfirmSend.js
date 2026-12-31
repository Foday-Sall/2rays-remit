import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import BrandCard from '../../../src/components/brand/BrandCard';
import RollingNumber from '../../../src/components/ui/RollingNumber';
import PrimaryButton from '../../../src/components/ui/PrimaryButton';
import useConfirmSend from '../../../src/screens/send/useConfirmSend';
import { fmtGmd, fmtUsd } from '../../../src/utils/money';
import { fmtGmPhone } from '../../../src/utils/phoneFormat';
import { getsLabel, hasRealName } from '../../../src/utils/recipients';
import { colors, fonts } from '../../../src/theme';
import { WidePage, Columns, useWide } from './parts';
import Recipient from './Recipient';
import Lines from './Lines';

export default function ConfirmSend() {
  const { roomy, column } = useWide();
  const { contact, wallet, bank, quote, payoutName, rows, online, busy, error, pay } = useConfirmSend();
  if (!quote) return null;
  const number = wallet && hasRealName(contact.name) ? `${fmtGmPhone(contact.phone)} · ` : bank ? `${contact.phone} · ` : '';
  const total = fmtUsd(quote.totalUsd);
  return (
    <WidePage title="Review and pay" step={4}>
      <Columns>
        <BrandCard style={[styles.card, { padding: roomy ? 32 : 22 }]}>
          <Recipient onBlue wallet={wallet} bank={bank} name={contact.name} sub={`${number}${payoutName}`} size={56} />
          <View>
            <Text style={styles.gets}>{getsLabel(contact.name)}</Text>
            <RollingNumber text={fmtGmd(quote.receiveGmd)} size={roomy ? 58 : 40} maxWidth={column - 68} color={colors.white} />
          </View>
        </BrandCard>
        <View>
          <Lines rows={rows} total={total} style={styles.lines} />
          {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
          <PrimaryButton icon={online && !busy ? 'lock' : undefined} shine label={!online ? "You're offline" : busy ? 'Opening secure payment...' : `Pay ${total}`} disabled={busy || !online} onPress={pay} />
          <Text style={styles.note}>Pay by card. We never store your card number.</Text>
        </View>
      </Columns>
    </WidePage>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 390, borderRadius: 28, justifyContent: 'space-between' },
  gets: { fontFamily: fonts.regular, fontSize: 18, color: colors.white, marginBottom: 4 },
  lines: { marginBottom: 20 },
  error: { fontFamily: fonts.bold, fontSize: 15, color: colors.brandRed, textAlign: 'center', marginBottom: 12 },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray, textAlign: 'center', marginTop: 16 },
});
