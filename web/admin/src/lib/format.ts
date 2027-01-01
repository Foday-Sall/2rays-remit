import { WALLETS } from './words';
import type { Num } from './types';

export const usd = (cents: Num) => `$${(Number(cents) / 100).toFixed(2)}`;
export const gmd = (n: Num) => `D ${Number(n).toLocaleString('en-US')}`;
export const when = (s: string) => new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const ref = (id: string) => `2R-${id.slice(0, 8).toUpperCase()}`;
export const whole = (n: Num) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const round = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
export const total = <K extends string>(rows: Record<K, number>[], key: K) => rows.reduce((sum, r) => sum + r[key], 0);
export const minutesBehind = () => new Date().getTimezoneOffset();
export const dayName = (d: string, options: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', ...options });
export const place = (t: { bank_name?: string | null; channel: string }) => t.bank_name || WALLETS[t.channel] || t.channel;
export const day = (s: string) => new Date(s).toLocaleDateString(undefined, { dateStyle: 'medium' });
