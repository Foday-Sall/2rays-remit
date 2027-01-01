import { describe, expect, test } from "vitest";
import { makeQuote, type Pricing } from "../../src/services/payments/quote.ts";

const base: Pricing = { rate: 72, profitPct: 0.01, payoutPct: 0.016, stripePct: 0.029, stripeFlatUsd: 0.3, minUsd: 5, maxUsd: 10000 };
// The same numbers every run, so a failure can be repeated.
const random = (() => { let s = 7; return () => (s = (s * 48271) % 2147483647) / 2147483647; })();
const between = (low: number, high: number, decimals: number) => +(low + random() * (high - low)).toFixed(decimals);

describe("money sums", () => {
  test("20,000 random prices add up to the cent, and we are never short", () => {
    for (let i = 0; i < 20_000; i++) {
      const p = { ...base, rate: between(1, 500, 4), profitPct: between(0, 0.1, 5), payoutPct: between(0, 0.1, 5), stripePct: between(0, 0.1, 5), stripeFlatUsd: between(0, 5, 2) };
      const cents = Math.round(between(5, 10000, 2) * 100), q = makeQuote(cents / 100, p);
      expect(q.sendCents).toBe(cents);
      expect(q.totalCents).toBe(q.sendCents + q.feeCents);
      for (const n of [q.sendCents, q.feeCents, q.totalCents, q.receiveGmd]) expect(Number.isSafeInteger(n) && n >= 0).toBe(true);
      // Worked out again in whole numbers: what is left after Stripe covers the send, the payout and our fee, with at most one cent over.
      const pct = (v: number) => BigInt(Math.round(v * 1e5));
      const left = (total: number) => BigInt(total) * (100000n - pct(p.stripePct)) - BigInt(Math.round(p.stripeFlatUsd * 100)) * 100000n;
      const needed = BigInt(cents) * (100000n + pct(p.payoutPct) + pct(p.profitPct));
      expect(left(q.totalCents) >= needed && left(q.totalCents - 1) < needed).toBe(true);
      // The family gets every whole dalasi and never one too many.
      const exact = BigInt(cents) * BigInt(Math.round(p.rate * 1e4));
      expect(BigInt(q.receiveGmd) * 1000000n <= exact && BigInt(q.receiveGmd + 1) * 1000000n > exact).toBe(true);
    }
  });

  test("the amounts that break plain decimals are right", () => {
    for (const [usd, cents] of [[10.1, 1010], [19.99, 1999], [1.005 * 10, 1005], [8.2 + 0.1, 830], [33.33, 3333], [4999.995, 500000]]) expect(makeQuote(usd, base).sendCents).toBe(cents);
  });

  test("zero, negative, huge and strange amounts are refused", () => {
    for (const bad of [0, -0, -100, -0.01, 4.99, 10000.01, 1e21, Infinity, -Infinity, NaN, Number.MAX_SAFE_INTEGER]) expect(() => makeQuote(bad, base)).toThrow(/Amount must be between/);
  });

  test("sending in many small parts is never cheaper than sending once", () => {
    const fee = (usd: number) => makeQuote(usd, base).feeCents;
    expect(fee(50) * 20).toBeGreaterThan(fee(1000));
    expect(makeQuote(50, base).receiveGmd * 20).toBeLessThanOrEqual(makeQuote(1000, base).receiveGmd);
  });
});
