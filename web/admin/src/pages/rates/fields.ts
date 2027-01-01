import type { IconName } from '@/components/Icon';
import type { Pricing } from '@/lib/types';

export type Setting = [key: string, label: string, value: number, icon: IconName];

const percent = (f: number) => +(f * 100).toFixed(3);

export const fees = (p: Pricing): Setting[] => [
  ['rate', 'Exchange rate (dalasi for $1)', p.rate, 'transfers'], ['feePercent', 'Our fee %', percent(p.profitPct), 'percent'],
  ['stripePercent', 'Stripe cost %', percent(p.stripePct), 'payments'], ['stripeFlat', 'Stripe fixed cost $', p.stripeFlatUsd, 'payments'],
  ['payoutPercent', 'Waychit cost %', percent(p.payoutPct), 'send'], ['maxPayoutGmd', 'Largest hand-made payout (dalasi)', p.maxPayoutGmd, 'cash'],
  ['dailyPayoutGmd', 'Most paid by hand in 24 hours (dalasi)', p.dailyPayoutGmd, 'clock'],
  ['codesPerAddress', 'Codes per email or number in an hour', p.codesPerAddress, 'lock'], ['codesPerHour', 'Codes in total in an hour', p.codesPerHour, 'lock'],
];

export const limits = (p: Pricing): Setting[] => [['minUsd', 'Smallest send $', p.minUsd, 'cash'], ['maxUsd', 'Largest send $', p.maxUsd, 'cash'], ['dailyUsd', 'Most in 24 hours $', p.dailyUsd, 'clock'], ['monthlyUsd', 'Most in 30 days $', p.monthlyUsd, 'calendar']];
