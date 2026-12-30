import { expect, test } from "vitest";
import { BadRequest } from "../../src/errors.ts";
import { makeQuote, type Pricing } from "../../src/services/payments/quote.ts";

const pricing: Pricing = { rate: 72, profitPct: 0.01, payoutPct: 0.016, stripePct: 0.029, stripeFlatUsd: 0.3, minUsd: 5, maxUsd: 1000 };

test("$50 matches the app and the old backend", () => {
  expect(makeQuote(50, pricing)).toEqual({ sendCents: 5000, feeCents: 315, totalCents: 5315, receiveGmd: 3600, rate: 72 });
});

test("after Stripe's cut the fee still covers the payout fee and the profit", () => {
  for (const usd of [5, 12.34, 99.99, 250, 1000]) {
    const q = makeQuote(usd, pricing);
    const afterStripe = q.totalCents - (q.totalCents * 0.029 + 30);
    expect(afterStripe).toBeGreaterThanOrEqual(q.sendCents * 1.026 - 0.001);
  }
});

test("receive amount rounds down to a whole dalasi", () => {
  expect(makeQuote(12.34, pricing).receiveGmd).toBe(888);
});

test("amounts outside the limits are refused", () => {
  expect(() => makeQuote(4.99, pricing)).toThrow(BadRequest);
  expect(() => makeQuote(1000.01, pricing)).toThrow(BadRequest);
  expect(() => makeQuote(NaN, pricing)).toThrow(BadRequest);
});
