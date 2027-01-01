import type { IconName } from '@/components/Icon';
import type { Pricing } from '@/lib/types';

export type Setting = { key: string; label: string; note: string; icon: IconName; read: (p: Pricing) => number };
export type Group = { title: string; note: string; icon: IconName; fields: Setting[] };
export type Values = Record<string, string>;

const percent = (f: number) => +(f * 100).toFixed(3);

export const PRICE: Group = { title: 'Your price', note: 'The two you change most', icon: 'rates', fields: [
  { key: 'rate', label: 'Dalasi for $1', note: 'What the family gets for each dollar', icon: 'transfers', read: (p) => p.rate },
  { key: 'feePercent', label: 'Your fee %', note: 'What you keep from each send', icon: 'percent', read: (p) => percent(p.profitPct) },
] };
export const COSTS: Group = { title: 'What Stripe and Waychit take', note: 'Change these only when they change their prices', icon: 'payments', fields: [
  { key: 'stripePercent', label: 'Stripe %', note: 'Of every card payment', icon: 'payments', read: (p) => percent(p.stripePct) },
  { key: 'stripeFlat', label: 'Stripe fixed $', note: 'Added to every card payment', icon: 'payments', read: (p) => p.stripeFlatUsd },
  { key: 'payoutPercent', label: 'Waychit %', note: 'For sending to the wallet or bank', icon: 'send', read: (p) => percent(p.payoutPct) },
] };
export const LIMITS: Group = { title: 'How much a customer can send', note: 'For one person only: Customers, open them, Change limits', icon: 'gauge', fields: [
  { key: 'minUsd', label: 'Smallest send $', note: 'Nobody can send less', icon: 'cash', read: (p) => p.minUsd },
  { key: 'maxUsd', label: 'Largest send $', note: 'The most in one send', icon: 'cash', read: (p) => p.maxUsd },
  { key: 'dailyUsd', label: 'Most in 24 hours $', note: 'All their sends added up', icon: 'clock', read: (p) => p.dailyUsd },
  { key: 'monthlyUsd', label: 'Most in 30 days $', note: 'All their sends added up', icon: 'calendar', read: (p) => p.monthlyUsd },
] };
export const SAFETY: Group = { title: 'Safety', note: 'Protects your money if something goes wrong', icon: 'shield', fields: [
  { key: 'maxPayoutGmd', label: 'Send money page: most at once (dalasi)', note: 'When an admin sends by hand', icon: 'cash', read: (p) => p.maxPayoutGmd },
  { key: 'dailyPayoutGmd', label: 'Send money page: most in 24 hours (dalasi)', note: 'All admins added up', icon: 'clock', read: (p) => p.dailyPayoutGmd },
  { key: 'codesPerAddress', label: 'Login and PIN codes per person in an hour', note: 'Stops someone flooding a customer', icon: 'lock', read: (p) => p.codesPerAddress },
  { key: 'codesPerHour', label: 'Login and PIN codes for everyone in an hour', note: 'Stops a bot using up your emails', icon: 'lock', read: (p) => p.codesPerHour },
  { key: 'refundsPerDay', label: 'Refunds per person in 24 hours', note: 'Stripe keeps its fee each time you refund', icon: 'refund', read: (p) => p.refundsPerDay },
  { key: 'cardTriesPerDay', label: 'Failed cards per person in 24 hours', note: 'Stops a thief testing stolen cards', icon: 'payments', read: (p) => p.cardTriesPerDay },
] };

const ALL = [PRICE, COSTS, LIMITS, SAFETY].flatMap((g) => g.fields);
export const startValues = (p: Pricing): Values => Object.fromEntries(ALL.map((f) => [f.key, String(f.read(p))]));
// What the admin changed, in words.
export const changed = (p: Pricing, values: Values) => ALL.filter((f) => Number(values[f.key]) !== f.read(p)).map((f) => `${f.label}: ${f.read(p)} to ${values[f.key]}`);
