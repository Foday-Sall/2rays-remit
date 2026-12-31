import { dayName, usd } from '@/lib/format';
import type { Day } from '@/lib/types';

export type Measure = 'cents' | 'transfers' | 'customers';

const WORDS = { cents: 'Dollars sent', transfers: 'Transfers', customers: 'New customers' };

export function dayBars(days: Day[], key: Measure) {
  const fortnight = days.slice(-14);
  return {
    data: fortnight.map((d, i) => ({
      value: key === 'cents' ? d.cents / 100 : d[key],
      label: i === fortnight.length - 1 ? 'Today' : dayName(d.day, { month: 'short', day: 'numeric' }),
      tip: `${dayName(d.day, { weekday: 'short', month: 'short', day: 'numeric' })}: ${key === 'cents' ? usd(d.cents) : `${d[key]} ${key === 'transfers' ? 'transfers' : 'new customers'}`}`,
    })),
    format: (v: number) => (key === 'cents' ? `$${Math.round(v).toLocaleString('en-US')}` : String(v)),
    about: `${WORDS[key]} each day, last 14 days`,
  };
}
