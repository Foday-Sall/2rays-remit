import type { Payment } from '@/lib/types';

const CARDS: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', unionpay: 'UnionPay', jcb: 'JCB', diners: 'Diners' };
const WALLET_PAY: Record<string, string> = { apple_pay: 'Apple Pay', google_pay: 'Google Pay' };

function cardName(card: string | null) {
  if (!card) return 'Card';
  const [brand, last4] = card.split(' ');
  return `${CARDS[brand] || 'Card'}${last4 ? ` ending ${last4}` : ''}`;
}

export const paidWith = (p: Payment) => [cardName(p.card), WALLET_PAY[p.wallet ?? '']].filter(Boolean).join(' · ');
