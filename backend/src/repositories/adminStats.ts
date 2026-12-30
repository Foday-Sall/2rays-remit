// Money counts as sent once it is paid and not given back.
export const SENT = "status in ('PAID', 'PAYOUT_PENDING', 'DELIVERED')";
export const numbers = (rows: any[], ...keys: string[]) => rows.map((r) => ({ ...r, ...Object.fromEntries(keys.map((k) => [k, Number(r[k])])) }));

// Days are the admin's own days: the browser says how many minutes it is behind UTC.
export const minutes = (v: unknown) => Math.max(-840, Math.min(840, Math.trunc(Number(v)) || 0));
