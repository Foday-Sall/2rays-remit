import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SvgXml } from 'react-native-svg';
import { Page, FadeIn } from '../../components/ui/Motion';
import WIcon from '../../components/ui/Icon';
import { shareText } from '../../platform/share';
import RemitLogo from '../../components/brand/RemitLogo';
import ProviderLogo from '../../components/brand/ProviderLogo';
import { useStore } from '../../store';
import { colors, fonts, FEE_GMD, GMD_PER_USD } from '../../theme';
import { fmtGmd, fmtGmPhone, fmtUsd } from '../../utils/format';
import { WALLETS, BANK_LOGOS, ANY_BANK } from '../../utils/providers';
import { BANKS } from '../../utils/contacts';
import { txIconXml, isSquareIcon, isTransfer } from '../../utils/txIcons';
import { canReceiveMoney } from '../../utils/phone';
import { transferStatus } from '../../services/payments';


const TEXT = colors.ink;

function findPayout(provider) {
  const name = String(provider || '').toLowerCase();
  const wallet = WALLETS.find((w) => w.name.toLowerCase() === name);
  if (wallet) return { name: wallet.name, logo: wallet.svg, wallet };
  const bank = BANKS.find((b) => b.name.toLowerCase() === name) || (['bank account', 'bank deposit'].includes(name) ? ANY_BANK : null);
  if (bank) return { name: bank.name, logo: BANK_LOGOS[bank.svg], bank };
  return null;
}

function Row({ label, value, sub, children }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValueWrap}>
        {children || <Text style={styles.rowValue} selectable>{value}</Text>}
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

function ActionTile({ label, onPress, accent, children }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
      <Text style={[styles.tileLabel, accent && styles.tileAccent]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

function BackHeader({ onBack }) {
  return (
    <View style={styles.header}>
      <Pressable style={styles.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
        <WIcon name="back" size={24} color={colors.ink} />
      </Pressable>
    </View>
  );
}

export default function TransactionDetail() {
  const nav = useNavigation();
  const route = useRoute();
  const { state, dispatch } = useStore();
  const tx = state.txs.find((item) => item.id === route.params?.transactionId);

  // The server knows if it arrived or was refunded; the phone only knows it was paid.
  const { id, transferId } = tx || {};
  useEffect(() => {
    if (!transferId) return;
    transferStatus(transferId).then((now) => now && dispatch({ type: 'TX_STATUS', id, status: now.label })).catch(() => {});
  }, [id, transferId, dispatch]);

  if (!tx) {
    return (
      <Page edges={['top', 'bottom']} bg={colors.bg}>
        <BackHeader onBack={() => nav.goBack()} />
        <View style={styles.missing}>
          <Text style={styles.missingTitle}>Transaction not found</Text>
          <Text style={styles.missingCopy}>This activity may no longer be available.</Text>
        </View>
      </Page>
    );
  }

  const outgoing = Number(tx.amount) < 0;
  const sign = outgoing ? '-' : '+';
  const rate = Number(tx.exchangeRate || tx.rate) || GMD_PER_USD;
  const amountGmd = Math.abs(Number(tx.amount) || 0);
  const amountUsd = tx.amountUsd != null ? Math.abs(Number(tx.amountUsd)) : amountGmd / rate;
  const feeGmd = tx.feeGmd != null ? Math.max(0, Number(tx.feeGmd) || 0) : (outgoing ? FEE_GMD : 0);
  const recipient = tx.contactName || String(tx.title || '2Rays wallet').replace(/^(sent to|transfer to)\s*/i, '');
  const rawPhone = String(tx.contactPhone || '');
  const phone = fmtGmPhone(rawPhone);
  const date = new Date(tx.date);
  const validDate = !Number.isNaN(date.getTime());
  const dateText = validDate
    ? `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} ${date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
    : 'Date unavailable';
  const reference = tx.reference || `2R-${String(tx.id || '').replace(/^tx/i, '').toUpperCase()}`;
  const status = tx.status || 'Completed';
  const payout = outgoing && isTransfer(tx.type) ? findPayout(tx.provider) : null;
  const iconXml = txIconXml(tx.type);
  const title = outgoing ? `Sent to ${recipient}` : tx.title || 'Wallet activity';

  const usd = (gmd) => fmtUsd(gmd / rate);

  const sendAgain = () => {
    const contact = {
      id: `again-${tx.id}`,
      name: recipient,
      phone: rawPhone,
      country: 'The Gambia',
      ...(payout && { provider: payout.name }),
      ...(tx.accountNumber && { accountNumber: tx.accountNumber }),
    };
    // an entry without a number that can receive cannot be repeated: pick the person again
    if (!payout?.bank && !canReceiveMoney(rawPhone)) return nav.navigate('SendMoney');
    if (payout?.wallet) return nav.navigate('Amount', { contact, wallet: payout.wallet });
    if (payout?.bank) return nav.navigate('Amount', { contact, bank: payout.bank });
    return nav.navigate('Wallets', { contact });
  };

  const shareReceipt = () => shareText(`2Rays receipt\n${title}\n${sign}${fmtGmd(amountGmd)} (${sign}${fmtUsd(amountUsd)})\nTransaction ID: ${reference}`);

  return (
    <Page edges={['top', 'bottom']} bg={colors.bg}>
      <BackHeader onBack={() => nav.goBack()} />
      <FadeIn style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={[styles.typeIcon, isSquareIcon(tx.type) ? styles.typeSquare : null]}>
              <SvgXml xml={iconXml} width={64} height={64} />
            </View>
            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{sign}{fmtGmd(amountGmd)}</Text>
            <Text style={styles.amountUsd}>{sign}{fmtUsd(amountUsd)}</Text>
            <Text style={styles.title} numberOfLines={2}>{title}{phone ? ` ${phone}` : ''}</Text>
          </View>

          <View style={styles.actions}>
            {payout ? (
              <ActionTile label={`Via ${payout.name}`} onPress={sendAgain} accent>
                <ProviderLogo xml={payout.logo} size={56} radius={28} fit={!!payout.bank || !!(payout.wallet && payout.wallet.fit)} />
              </ActionTile>
            ) : null}
            <ActionTile label="Share" onPress={shareReceipt}>
              <View style={[styles.circle, styles.circleMuted]}>
                <WIcon name="share" size={24} color={colors.ink} />
              </View>
            </ActionTile>
          </View>

          <View style={styles.card}>
            <Row label={outgoing ? 'Amount received' : 'Amount added'} value={fmtGmd(amountGmd)} sub={fmtUsd(amountUsd)} />
            <Row label="Status">
              <View style={styles.status}>
                {status === 'Completed' ? <WIcon name="checkcircle" size={18} color={colors.positive} /> : null}
                <Text style={styles.rowValue}>{status}</Text>
              </View>
            </Row>
            <Row label="Fee" value={fmtGmd(feeGmd)} sub={usd(feeGmd)} />
            <Row label="Exchange rate" value={`$1 = D ${rate.toFixed(2)}`} />
            <Row label="Date & time" value={dateText} />
            <Row label="Transaction ID" value={reference} />
          </View>

          <View style={styles.footer}>
            <RemitLogo width={24} height={27} />
            <Text style={styles.footerText}>Powered by 2Rays Remit</Text>
          </View>
        </ScrollView>
      </FadeIn>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 16 },
  back: { width: 44, height: 44, justifyContent: 'center' },
  scroll: { paddingHorizontal: 20, paddingBottom: 32 },
  hero: { alignItems: 'center', paddingTop: 8, paddingBottom: 24 },
  typeIcon: { width: 72, height: 72, borderRadius: 36, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  typeSquare: { borderRadius: 18, backgroundColor: colors.white },
  amount: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 48, color: TEXT, textAlign: 'center' },
  amountUsd: { fontFamily: fonts.regular, fontSize: 16, color: colors.grayBlue, marginTop: 2 },
  title: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: TEXT, textAlign: 'center', marginTop: 10, maxWidth: '90%' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingVertical: 18,
    marginBottom: 16,
  },
  tile: { alignItems: 'center', minWidth: 96, gap: 10 },
  pressed: { opacity: 0.6 },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  circleMuted: { backgroundColor: colors.hairline },
  tileLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  tileAccent: { color: colors.blue },
  card: { backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 14, gap: 16 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 15, color: TEXT, flexShrink: 0 },
  rowValueWrap: { flex: 1, alignItems: 'flex-end' },
  rowValue: { fontFamily: fonts.regular, fontSize: 15, color: colors.gray, textAlign: 'right' },
  rowSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue, marginTop: 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 28 },
  footerText: { fontFamily: fonts.regular, fontSize: 13, color: colors.grayBlue },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  missingTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  missingCopy: { fontFamily: fonts.regular, fontSize: 15, color: colors.gray, marginTop: 8, textAlign: 'center' },
});
