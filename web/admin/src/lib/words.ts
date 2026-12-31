// What the server calls things, in plain words.
export const WALLETS: Record<string, string> = { wave: 'Wave', afrimoney: 'Afrimoney', qmoney: 'QMoney', yonna: 'Yonna', aps: 'APS Wallet', bank: 'Bank' };
export type Tone = 'plain' | 'green' | 'amber' | 'blue' | 'red' | 'white';
export const STATUS: Record<string, [string, Tone]> = {
  CREATED: ['Not paid', 'plain'], EXPIRED: ['Expired', 'plain'], PAID: ['Paid, waiting', 'amber'], PAYOUT_PENDING: ['Sending', 'amber'],
  DELIVERED: ['Completed', 'green'], PAYOUT_FAILED: ['Refunding', 'red'], REFUNDED: ['Refunded', 'red'],
  pending: ['To review', 'amber'], approved: ['Verified', 'green'], rejected: ['Rejected', 'red'],
  needs_response: ['Reply needed', 'red'], warning_needs_response: ['Reply needed', 'red'], under_review: ['Bank is deciding', 'amber'], warning_under_review: ['Bank is deciding', 'amber'],
  won: ['Won', 'green'], lost: ['Lost', 'red'], warning_closed: ['Closed', 'green'],
  succeeded: ['Completed', 'green'], failed: ['Failed', 'red'], reversed: ['Reversed', 'red'], unknown: ['Not confirmed', 'amber'], sending: ['Sending', 'amber'],
};
export const PAID_BY: Record<string, string> = { zelle: 'Zelle', cash: 'Cash', other: 'Other' };
export const REASONS: Record<string, string> = { fraudulent: 'They say they did not pay', product_not_received: 'They say it never arrived', duplicate: 'They say they were charged twice', unrecognized: 'They do not recognise it', credit_not_processed: 'They say a refund is missing', general: 'No reason given' };
