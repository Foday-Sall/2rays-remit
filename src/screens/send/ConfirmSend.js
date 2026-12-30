import React, { useEffect, useRef, useState } from 'react';
import SendHeader from '../../components/send/SendHeader';
import BrandCard from '../../components/brand/BrandCard';
import RollingNumber from '../../components/ui/RollingNumber';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Page, FadeIn, useResponsive } from '../../components/ui/Motion';
import WIcon from '../../components/ui/Icon';
import ProviderLogo from '../../components/brand/ProviderLogo';
import PrimaryButton from '../../components/ui/PrimaryButton';
import { useStore } from '../../store';
import { usePricing } from '../../services/pricing';
import { useMyPricing } from '../../services/limits';
import { makeQuote } from '../../utils/quote';
import { colors, fonts } from '../../theme';
import { fmtGmd, fmtUsd, fmtGmPhone } from '../../utils/format';
import { getsLabel, hasRealName } from '../../utils/recipients';
import { BANK_LOGOS } from '../../utils/providers';
import { paymentsAreLive, payWithStripe, warmUpPayments } from '../../services/payments';
import useOnline from '../../hooks/useOnline';
import { kycStatus } from '../../services/kyc';

export default function ConfirmSend() {
  const nav = useNavigation();
  const route = useRoute();
  const { contact, wallet, bank, quote: shown } = route.params || {};
  // Re-price with the live rate and fee, so the total on this screen is what the server charges.
  const pricing = useMyPricing(usePricing().pricing);
  const quote = shown && makeQuote(shown.sendUsd, pricing);
  const { dispatch } = useStore();
  const online = useOnline();
  const { isTablet, isShort, ui, width } = useResponsive();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sent = useRef(false); // a fast double-tap must never charge twice
  const total = quote?.totalUsd;
  useEffect(() => (total ? warmUpPayments(total, fmtUsd(total)) : undefined), [total]);
  // The smallest or largest amount changed while this was open: back to choosing an amount, not a blank page.
  const noLongerAllowed = !quote && !busy;
  useEffect(() => {
    if (!noLongerAllowed) return;
    if (nav.canGoBack()) nav.goBack(); else nav.reset({ index: 0, routes: [{ name: 'Main' }] });
  }, [noLongerAllowed, nav]);
  if (!quote) return null;
  const payoutName = wallet?.name || bank?.name || contact?.provider || '2Rays wallet';

  // Runs only after Stripe's sheet accepted the payment.
  const send = (paid) => {
    if (sent.current) return;
    sent.current = true;
    const createdAt = new Date();
    const reference = paid.transferId ? `2R-${paid.transferId.slice(0, 8).toUpperCase()}` : `2R-${createdAt.getTime().toString(36).toUpperCase()}`;
    const tx = {
      id: `tx${createdAt.getTime()}`,
      reference,
      type: wallet ? 'wallet' : bank ? 'bank' : 'send',
      title: `Sent to ${contact.name}`,
      contactName: contact.name,
      contactPhone: contact.phone || '',
      provider: payoutName,
      amount: -quote.receiveGmd,
      amountGmd: quote.receiveGmd,
      amountUsd: quote.sendUsd,
      exchangeRate: quote.rate,
      feeUsd: quote.feeUsd,
      feeGmd: +(quote.feeUsd * quote.rate).toFixed(2),
      paidUsd: quote.totalUsd,
      paidWith: paid.method || 'Card',
      transferId: paid.transferId,
      status: paid.demo ? 'Completed' : 'On its way',
      date: createdAt.toISOString(),
    };
    dispatch({ type: 'ADD_TX', tx, delta: 0 });
    nav.replace('Sending', { contact, wallet, bank, quote, payoutName, reference, transferId: paid.transferId });
  };

  const pay = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    // A first send needs an approved ID. If the question cannot be asked, the server still decides.
    const id = paymentsAreLive ? await kycStatus().catch(() => null) : null;
    if (id && !['approved', 'off'].includes(id.status)) {
      setBusy(false);
      return nav.navigate('VerifyIdentity');
    }
    const recipient = {
      sendUsd: quote.sendUsd,
      receiveGmd: quote.receiveGmd,
      channel: wallet?.id || 'bank',
      phone: contact.phone,
      accountNumber: contact.accountNumber || contact.phone,
      bankName: bank?.svg === 'bank' ? undefined : bank?.name,
      recipientName: contact.name,
    };
    const result = await payWithStripe(recipient, quote.totalUsd, fmtUsd(quote.totalUsd));
    setBusy(false);
    if (result.ok) return send(result);
    if (!result.canceled) setError(result.message || 'Payment failed. Try again.');
  };

  const k = isTablet ? ui : 1;
  const logo = (isShort ? 44 : 52) * k;
  const rows = [
    ['Exchange rate', `$1 = D ${quote.rate.toFixed(2)}`],
    ['Arrives', 'Usually within minutes'],
    ['You send', fmtUsd(quote.sendUsd)],
    ['Fee', fmtUsd(quote.feeUsd)],
  ];
  const text = { fontSize: 16 * k };

  return (
    <Page edges={['top', 'bottom']} bg={colors.white}>
      <SendHeader title="Review and pay" step={4} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <BrandCard style={[styles.top, { padding: (isShort ? 16 : 22) * k }]}>
            <View style={styles.recipient}>
              {wallet ? <ProviderLogo xml={wallet.svg} size={logo} radius={logo * 0.3} fit={!!wallet.fit} />
                : bank ? <ProviderLogo xml={BANK_LOGOS[bank.svg]} size={logo} radius={logo * 0.3} fit />
                  : <View style={[styles.personAvatar, { width: logo, height: logo }]}><WIcon name="person" size={24} color={colors.blue} /></View>}
              <View style={styles.recMid}>
                <Text style={[styles.recName, { fontSize: 18 * k }]} numberOfLines={1}>{contact.name}</Text>
                <Text style={[styles.recSub, { fontSize: 14 * k }]} numberOfLines={1}>{wallet && hasRealName(contact.name) ? `${fmtGmPhone(contact.phone)} · ` : bank ? `${contact.phone} · ` : ''}{payoutName}</Text>
              </View>
            </View>
            <Text style={[styles.getLabel, { marginTop: (isShort ? 16 : 28) * k, fontSize: 15 * k }]}>{getsLabel(contact.name)}</Text>
            <RollingNumber text={fmtGmd(quote.receiveGmd)} size={46 * k} maxWidth={Math.min(width, 600) - 84} color={colors.white} />
          </BrandCard>
        </FadeIn>

        {/* the torn edge that makes the two halves one ticket */}
        <View style={styles.tear}>
          <View style={[styles.notch, styles.notchLeft]} />
          <View style={styles.dashes} />
          <View style={[styles.notch, styles.notchRight]} />
        </View>

        <View style={[styles.bottom, { paddingHorizontal: (isShort ? 16 : 22) * k }]}>
          {rows.map(([label, value], i) => (
            <FadeIn key={label} delay={140 + i * 60} style={[styles.row, { paddingVertical: (isShort ? 6 : 9) * k }]}>
              <Text style={[styles.rowLabel, text]}>{label}</Text>
              <Text style={[styles.rowValue, text]}>{value}</Text>
            </FadeIn>
          ))}
          <View style={styles.hairline} />
          <FadeIn delay={400} style={styles.row}>
            <Text style={[styles.totalLabel, { fontSize: 20 * k }]}>You pay</Text>
            <RollingNumber text={fmtUsd(quote.totalUsd)} size={26 * k} />
          </FadeIn>
        </View>
        <Text style={[styles.note, { fontSize: 13 * k }]}>{paymentsAreLive ? 'Card payments are processed securely by Stripe.' : 'Test mode: pay with card 4242 4242 4242 4242, any future date, any CVC. Nothing is charged.'}</Text>
      </ScrollView>

      <View style={styles.footer}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton icon={online && !busy ? 'lock' : undefined} shine label={!online ? "You're offline" : busy ? 'Opening secure payment...' : `Pay ${fmtUsd(quote.totalUsd)}`} disabled={busy || !online} onPress={pay} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20 },
  top: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  recipient: { flexDirection: 'row', alignItems: 'center' },
  personAvatar: { borderRadius: 16, backgroundColor: colors.periwinkle, alignItems: 'center', justifyContent: 'center' },
  recMid: { marginLeft: 12, flex: 1 },
  recName: { fontFamily: fonts.bold, color: colors.white },
  recSub: { fontFamily: fonts.regular, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  getLabel: { fontFamily: fonts.regular, color: 'rgba(255,255,255,0.9)', marginBottom: 2 },
  tear: { height: 24, backgroundColor: colors.bg, justifyContent: 'center' },
  dashes: { marginHorizontal: 22, height: 0, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
  notch: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white, top: -12 },
  notchLeft: { left: -12 },
  notchRight: { right: -12 },
  bottom: { backgroundColor: colors.bg, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingBottom: 16 },
  hairline: { height: 1, backgroundColor: colors.border, marginVertical: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  rowLabel: { fontFamily: fonts.regular, color: colors.gray },
  rowValue: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.bold, color: colors.ink },
  totalLabel: { fontFamily: fonts.bold, color: colors.ink },
  error: { fontFamily: fonts.bold, fontSize: 14, color: colors.brandRed, textAlign: 'center', marginBottom: 10 },
  note: { fontFamily: fonts.regular, lineHeight: 19, color: colors.gray, textAlign: 'center', marginTop: 14 },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
});
