import type { Pricing } from '@/lib/types';

export type Setting = [key: string, label: string, value: number];

const percent = (f: number) => +(f * 100).toFixed(3);

export const fees = (p: Pricing): Setting[] => [
  ['rate', 'Exchange rate (dalasi for $1)', p.rate], ['feePercent', 'Our fee %', percent(p.profitPct)],
  ['stripePercent', 'Stripe cost %', percent(p.stripePct)], ['stripeFlat', 'Stripe fixed cost $', p.stripeFlatUsd],
  ['payoutPercent', 'Waychit cost %', percent(p.payoutPct)], ['maxPayoutGmd', 'Largest hand-made payout (dalasi)', p.maxPayoutGmd],
  ['dailyPayoutGmd', 'Most paid by hand in 24 hours (dalasi)', p.dailyPayoutGmd],
  ['codesPerAddress', 'Codes per email or number in an hour', p.codesPerAddress], ['codesPerHour', 'Codes in total in an hour', p.codesPerHour],
];

export const limits = (p: Pricing): Setting[] => [['minUsd', 'Smallest send $', p.minUsd], ['maxUsd', 'Largest send $', p.maxUsd], ['dailyUsd', 'Most in 24 hours $', p.dailyUsd], ['monthlyUsd', 'Most in 30 days $', p.monthlyUsd]];
