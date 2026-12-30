import { WALLETS } from './words.js';

export const usd = (cents) => `$${(Number(cents) / 100).toFixed(2)}`;
export const gmd = (n) => `D ${Number(n).toLocaleString('en-US')}`;
export const when = (s) => new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const ref = (id) => `2R-${id.slice(0, 8).toUpperCase()}`;
export const whole = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const round = (cents) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
export const total = (rows, key) => rows.reduce((sum, r) => sum + r[key], 0);
export const minutesBehind = () => new Date().getTimezoneOffset();
export const dayName = (d, options) => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', ...options });
export const place = (t) => t.bank_name || WALLETS[t.channel] || t.channel;
