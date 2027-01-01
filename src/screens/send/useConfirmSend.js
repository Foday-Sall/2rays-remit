// Paying for a transfer: the final price, the ID check, the card payment and saving the result.
import { useEffect, useRef, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useStore } from '../../store';
import { usePricing } from '../../services/send/pricing';
import { useMyPricing } from '../../services/send/limits';
import { makeQuote } from '../../utils/quote';
import { fmtUsd } from '../../utils/money';
import { payWithStripe, warmUpPayments } from '../../services/send/payments';
import useOnline from '../../hooks/useOnline';
import { kycStatus } from '../../services/account/kyc';
import { pinState } from '../../services/pin/serverPin';

export default function useConfirmSend() {
  const nav = useNavigation();
  const route = useRoute();
  const { contact, wallet, bank, quote: shown } = route.params || {};
  // Re-price with the live rate and fee, so the total on this screen is what the server charges.
  const pricing = useMyPricing(usePricing().pricing);
  const quote = shown && makeQuote(shown.sendUsd, pricing);
  const { dispatch } = useStore();
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sent = useRef(false); // a fast double-tap must never charge twice
  const total = quote?.totalUsd;
  useEffect(() => (total ? warmUpPayments(total, fmtUsd(total)) : undefined), [total]);
  // The limits changed while this was open: back to choosing an amount, not a blank page.
  const noLongerAllowed = !quote && !busy;
  useEffect(() => {
    if (!noLongerAllowed) return;
    if (nav.canGoBack()) nav.goBack(); else nav.reset({ index: 0, routes: [{ name: 'Main' }] });
  }, [noLongerAllowed, nav]);
  const payoutName = wallet?.name || bank?.name || contact?.provider || '2Rays wallet';

  // Runs only after Stripe's sheet accepted the payment.
  const send = (paid) => {
    if (sent.current) return;
    sent.current = true;
    const createdAt = new Date();
    const reference = `2R-${paid.transferId.slice(0, 8).toUpperCase()}`;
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
      status: 'On its way',
      date: createdAt.toISOString(),
    };
    dispatch({ type: 'ADD_TX', tx });
    nav.replace('Sending', { contact, wallet, bank, quote, payoutName, reference, transferId: paid.transferId });
  };

  const pay = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    // A first send needs an approved ID. If the question cannot be asked, the server still decides.
    const id = await kycStatus().catch(() => null);
    if (id && !['approved', 'off'].includes(id.status)) {
      setBusy(false);
      return nav.navigate('VerifyIdentity');
    }
    // Asked before the card form, so the PIN comes first. The server refuses a send without it.
    const secret = await pinState().catch(() => null);
    if (secret?.approved === false) {
      setBusy(false);
      return nav.navigate('SendPin', { digits: secret.digits });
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

  const rows = quote ? [
    ['Exchange rate', `$1 = D ${quote.rate.toFixed(2)}`],
    ['Arrives', 'Time depends on the wallet or bank'],
    ['You send', fmtUsd(quote.sendUsd)],
    ['Fee', fmtUsd(quote.feeUsd)],
  ] : [];
  return { contact, wallet, bank, quote, payoutName, rows, online, busy, error, pay };
}
