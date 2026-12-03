import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Share } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WIcon from '../components/Icon';
import ProviderLogo from '../components/ProviderLogo';
import RemitLogo from '../components/RemitLogo';
import { useStore } from '../store';
import { colors, fonts, FEE_GMD, GMD_PER_USD } from '../theme';
import { fmtGmd, fmtGmPhone, fmtUsd } from '../lib/format';
import { WALLETS } from '../lib/providers';

function ReceiptRow({ label, value, subvalue, strong = false }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <View style={styles.detailValueWrap}>
        <Text style={[styles.detailValue, strong ? styles.detailStrong : null]}>{value}</Text>
        {subvalue ? <Text style={styles.detailSubvalue}>{subvalue}</Text> : null}
      </View>
    </View>
  );
}

export default function TransactionDetail() {
  const nav = useNavigation();
  const route = useRoute();
  const { state } = useStore();
  const tx = state.txs.find((item) => item.id === route.params?.transactionId);

  if (!tx) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back">
            <WIcon name="back" size={22} color={colors.ink} />
          </Pressable>
          <Text style={styles.headerTitle}>Receipt</Text>
        </View>
        <View style={styles.missing}>
          <Text style={styles.missingTitle}>Transaction not found</Text>
          <Text style={styles.missingCopy}>This activity may no longer be available.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isOutgoing = Number(tx.amount) < 0;
  const amountGmd = Math.abs(Number(tx.amount) || 0);
  const rate = Number(tx.exchangeRate || tx.rate || GMD_PER_USD) || GMD_PER_USD;
  const amountUsd = tx.amountUsd != null ? Math.abs(Number(tx.amountUsd)) : amountGmd / rate;
  const feeGmd = tx.feeGmd != null ? Math.max(0, Number(tx.feeGmd) || 0) : (isOutgoing ? FEE_GMD : 0);
  const wallet = tx.type === 'wallet'
    ? WALLETS.find((item) => item.name.toLowerCase() === String(tx.provider || '').trim().toLowerCase() || item.id === String(tx.provider || '').trim().toLowerCase())
    : null;
  const recipient = tx.contactName || String(tx.title || '2Rays wallet').replace(/^(sent to|transfer to)\s*/i, '');
  const rawPhone = String(tx.contactPhone || '');
  const phoneDigits = rawPhone.replace(/\D/g, '');
  const phone = phoneDigits.length === 7 ? fmtGmPhone(rawPhone) : rawPhone;
  const date = new Date(tx.date);
  const dateText = Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
  const timeText = Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const hasBalanceAfter = tx.balanceAfterGmd != null && Number.isFinite(Number(tx.balanceAfterGmd));
  const balanceAfter = hasBalanceAfter ? Number(tx.balanceAfterGmd) : state.balance;
  const reference = tx.reference || `2R-${String(tx.id || '').replace(/^tx/i, '').toUpperCase() || '—'}`;
  const amountDisplay = `${isOutgoing ? '-' : '+'}${fmtUsd(amountUsd)}`;
  const status = tx.status || 'Completed';

  const shareReceipt = () => Share.share({
    message: `2Rays transaction receipt\n${isOutgoing ? 'Sent to' : 'Received'} ${recipient}\n${fmtGmd(amountGmd)} (${amountDisplay} USD)\nReference: ${reference}`,
  });

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Back to activity">
          <WIcon name="back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Transaction receipt</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <WIcon name="person" size={28} color={colors.blue} />
          </View>
          <Text style={styles.recipient} numberOfLines={2}>{recipient}</Text>
          <Text style={styles.transactionVerb}>{isOutgoing ? 'Transfer sent' : 'Wallet activity'}</Text>
          {phone ? <Text style={styles.phone}>{phone}</Text> : null}
          <Text style={styles.amount}>{amountDisplay}</Text>
          <Text style={styles.currencyLabel}>USD</Text>
        </View>

        <View style={styles.actionCard}>
          {wallet ? (
            <View style={styles.methodAction} accessibilityLabel={`Paid via ${wallet.name}`}>
              <ProviderLogo xml={wallet.svg} size={28} radius={9} />
              <Text style={styles.actionText}>Via {wallet.name}</Text>
            </View>
          ) : null}
          <Pressable
            style={({ pressed }) => [styles.shareAction, !wallet ? styles.shareActionFull : null, pressed ? styles.pressed : null]}
            onPress={shareReceipt}
            accessibilityRole="button"
            accessibilityLabel="Share transaction receipt"
          >
            <WIcon name="arrowup" size={18} color={colors.blue} />
            <Text style={styles.actionText}>Share</Text>
          </Pressable>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusIcon}>
            <WIcon name="checkcircle" size={22} color={colors.positive} />
          </View>
          <View style={styles.statusCopy}>
            <Text style={styles.statusTitle}>{status}</Text>
            <Text style={styles.statusSubtitle}>Your transaction has been processed</Text>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Transaction details</Text>
          <ReceiptRow label={isOutgoing ? 'Amount received' : 'Amount added'} value={`${fmtGmd(amountGmd)} GMD`} strong />
          <ReceiptRow label="Exchange rate" value={`1 USD = D ${rate.toFixed(2)}`} />
          <ReceiptRow label="Fee" value={`${fmtUsd(feeGmd / rate)} USD`} />
          <ReceiptRow label="Date & time" value={dateText} subvalue={timeText} />
          <ReceiptRow
            label={hasBalanceAfter ? 'New balance' : 'Current balance'}
            value={`${fmtUsd(balanceAfter / rate)} USD`}
            subvalue={`${fmtGmd(balanceAfter)} GMD`}
          />
          <View style={styles.divider} />
          <ReceiptRow label="Transaction ID" value={reference} />
        </View>

        <View style={styles.footer}>
          <RemitLogo width={30} height={34} />
          <Text style={styles.footerText}>Powered by 2Rays</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { minHeight: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 },
  back: { width: 48, height: 48, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontFamily: fonts.black, fontSize: 20, color: colors.ink, marginLeft: 4 },
  scroll: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 26, alignSelf: 'center', width: '100%', maxWidth: 560 },
  hero: { alignItems: 'center', paddingTop: 14, paddingBottom: 20 },
  avatar: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.periwinkle, marginBottom: 10 },
  recipient: { maxWidth: '92%', textAlign: 'center', fontFamily: fonts.black, fontSize: 20, lineHeight: 25, color: colors.ink },
  transactionVerb: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 4 },
  phone: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray, marginTop: 3 },
  amount: { fontFamily: fonts.black, fontSize: 34, color: colors.ink, marginTop: 14 },
  currencyLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.grayBlue, marginTop: 1 },
  actionCard: { minHeight: 64, flexDirection: 'row', gap: 10, padding: 8, backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.hairline, marginBottom: 12 },
  methodAction: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 13, backgroundColor: colors.bg, paddingHorizontal: 6 },
  shareAction: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 13, backgroundColor: colors.bg, paddingHorizontal: 8 },
  shareActionFull: { flex: 1 },
  actionText: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  pressed: { opacity: 0.68 },
  statusCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 18, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.hairline },
  statusIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paleGreen, marginRight: 12 },
  statusCopy: { flex: 1 },
  statusTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  statusSubtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.grayBlue, marginTop: 2 },
  detailsCard: { backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 16, paddingTop: 17, paddingBottom: 10, borderWidth: 1, borderColor: colors.hairline },
  sectionTitle: { fontFamily: fonts.black, fontSize: 16, color: colors.ink, marginBottom: 7 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingVertical: 9, gap: 12 },
  detailLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.grayBlue },
  detailValueWrap: { maxWidth: '62%', alignItems: 'flex-end' },
  detailValue: { textAlign: 'right', fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: colors.ink, flexShrink: 1 },
  detailStrong: { color: colors.blue, fontSize: 14 },
  detailSubvalue: { textAlign: 'right', fontFamily: fonts.regular, fontSize: 11, lineHeight: 15, color: colors.grayBlue, marginTop: 1 },
  divider: { height: 1, backgroundColor: colors.hairline, marginVertical: 5 },
  footer: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7, paddingTop: 18 },
  footerText: { fontFamily: fonts.bold, fontSize: 12, color: colors.grayBlue },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  missingTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  missingCopy: { fontFamily: fonts.regular, fontSize: 14, color: colors.grayBlue, marginTop: 8, textAlign: 'center' },
});
