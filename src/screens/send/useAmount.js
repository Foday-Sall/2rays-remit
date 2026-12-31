// Typing an amount: the live rate, the fee, the limits and what the family gets.
import { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fmtUsd } from '../../utils/money';
import { fmtGmPhone } from '../../utils/phoneFormat';
import { hasRealName } from '../../utils/recipients';
import { makeQuote } from '../../utils/quote';
import { failure } from '../../utils/haptics';
import { warmUpPayments } from '../../services/send/payments';
import { useMyPricing } from '../../services/send/limits';
import { useLivePricing, timeLabel } from '../../services/send/pricing';

const CHIPS = [25, 50, 100, 200];

// What the amount becomes after a key, or null when that key makes no sense, like a second dot.
export function nextAmount(amount, key) {
  if (key === '.') return amount.includes('.') ? null : `${amount || '0'}.`;
  if (/\.\d\d$/.test(amount)) return null;
  return amount === '0' ? key : amount + key;
}

export default function useAmount() {
  const nav = useNavigation();
  const { wallet = null, bank = null, contact = { name: 'New recipient', phone: '' } } = useRoute().params || {};
  const [amount, setAmount] = useState('');
  const [shakes, setShakes] = useState(0);
  const { pricing: prices, updatedAt, status, slow } = useLivePricing();
  const pricing = useMyPricing(prices);
  useEffect(() => { warmUpPayments(); }, []);
  const numeric = Number(amount);
  const quote = makeQuote(numeric, pricing);
  const payoutName = wallet?.name || bank?.name || contact.provider || '2Rays wallet';
  const rateNote = status === 'loading' ? (slow ? 'Slow connection. Getting the latest rate...' : 'Getting the latest rate...')
    : status === 'cached' ? `Couldn't update. Rate from ${timeLabel(updatedAt)}, may change.`
      : status === 'failed' ? "Couldn't load rates. Check your connection." : `$1 = D ${pricing.rate.toFixed(2)} · updated ${timeLabel(updatedAt)}`;
  const tooLow = !!pricing && numeric > 0 && numeric < pricing.minUsd;
  const most = pricing?.maxUsd.toLocaleString('en-US', { minimumFractionDigits: pricing.maxUsd % 1 ? 2 : 0 });
  const hint = !pricing ? ' ' : pricing.reached ? 'You reached your sending limit for now. Try again later.' : tooLow ? `Minimum is ${fmtUsd(pricing.minUsd)}` : quote ? `Fee ${fmtUsd(quote.feeUsd)} · You pay ${fmtUsd(quote.totalUsd)}` : `Send $${pricing.minUsd} to $${most}`;
  const sub = wallet ? (hasRealName(contact.name) ? `${fmtGmPhone(contact.phone)} · ${wallet.name}` : wallet.name) : bank ? `${contact.phone} · ${bank.name}` : contact.phone;

  const press = (key) => {
    const next = nextAmount(amount, key);
    if (next !== null && !(Number(next) > pricing?.maxUsd)) return setAmount(next);
    setShakes((n) => n + 1);
    failure();
  };

  const review = () => quote && nav.navigate('ConfirmSend', { contact: { ...contact, provider: payoutName }, quote, wallet, bank });

  return {
    contact, wallet, bank, amount, setAmount, shakes, quote, hint, rateNote, sub, press, review, pricing,
    chips: CHIPS.filter((value) => !pricing || (value >= pricing.minUsd && value <= pricing.maxUsd)),
    warn: tooLow || pricing?.reached,
    canReview: Boolean(quote) && status !== 'failed',
  };
}
