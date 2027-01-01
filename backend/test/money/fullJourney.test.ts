import { createHmac, randomUUID } from "node:crypto";
import { getMigrations } from "better-auth/db/migration";
import pg from "pg";
import Stripe from "stripe";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import { createAuth } from "../../src/auth/createAuth.ts";
import { makeGetUser } from "../../src/auth/getUser.ts";
import { stripePayments, type Payments } from "../../src/clients/stripe.ts";
import { waychitClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { payoutService } from "../../src/services/payouts/payout.ts";
import { vault } from "../../src/services/security/vault.ts";
import { jpeg, quiet } from "../helpers/dashboard.ts";

const url = process.env.TEST_DATABASE_URL, own = "http://localhost:3000", secret = "a-test-secret-that-is-long-enough", whsec = "whsec_journey";

// Everything is real here but the two companies: what Stripe and Waychit would answer is made up.
describe.skipIf(!url)("from sign-up to money in the wallet", () => {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=money_journey_test" });
  const atStripe = new Map<string, { amount: number; transferId: string; refunded: number }>();
  const atWaychit = new Map<string, { id: string; status: string; amount: number; to: string }>();
  let ending = "succeeded", api: ReturnType<typeof createApp>, awa: string, boss: string;

  const signIn = async (userId: string) => {
    const token = randomUUID();
    await pool.query(`insert into "session" (id, token, "userId", "expiresAt", "createdAt", "updatedAt") values ($1, $2, $3, now() + interval '7 days', now(), now())`, [randomUUID(), token, userId]);
    return `better-auth.session_token=${encodeURIComponent(`${token}.${createHmac("sha256", secret).update(token).digest("base64")}`)}`;
  };
  const ask = (who: string, method: "get" | "post" | "put", path: string) => request(api)[method](path).set("Cookie", who).set("Origin", own);

  const payments = {
    ...stripePayments("sk_test_journey", whsec),
    createPaymentIntent: async (t) => { atStripe.set(`pi_${t.id}`, { amount: t.totalCents, transferId: t.id, refunded: 0 }); return { id: `pi_${t.id}`, clientSecret: "secret" }; },
    check: async (pi) => { const p = atStripe.get(pi)!; return { status: "succeeded", amountCents: p.amount, currency: "usd", transferId: p.transferId, feeCents: 184, live: true, refundedCents: p.refunded, disputed: false }; },
    refund: async (t) => { const p = atStripe.get(t.stripePaymentIntentId!)!; p.refunded = p.amount; },
  } as Payments;

  beforeAll(async () => {
    for (const [name, value] of Object.entries({ BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: own, GOOGLE_WEB_CLIENT_ID: "c", GOOGLE_CLIENT_SECRET: "s" })) vi.stubEnv(name, value);
    await pool.query("drop schema if exists money_journey_test cascade; create schema money_journey_test");
    const auth = await createAuth({ pool, background: () => {} });
    await (await getMigrations(auth.options)).runMigrations();
    await migrate(pool);
    await pool.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ('awa', 'Awa', 'awa@example.com', true, now(), now()), ('boss', 'Boss', 'boss@example.com', true, now(), now())`);
    vi.stubGlobal("fetch", async (address: string, init: RequestInit = {}) => {
      const body = init.body && JSON.parse(String(init.body)), found = [...atWaychit.values()].find((p) => address.endsWith(p.id));
      if (init.method === "POST" && !atWaychit.has(body.clientReference)) atWaychit.set(body.clientReference, { id: `po_${body.clientReference}`, status: "pending", amount: body.amount, to: body.destination.phoneNumber });
      return Response.json({ data: body ? atWaychit.get(body.clientReference) : { ...found, status: ending } });
    });
    const waychit = waychitClient("https://waychit.test", "key");
    api = createApp({ pool, payments, waychit, payouts: payoutService(pool, payments, waychit, quiet), getUser: makeGetUser(auth), vault: vault("22".repeat(32)), adminEmails: ["boss@example.com"], allowedOrigins: [own], adminOrigin: own }, auth);
    [awa, boss] = [await signIn("awa"), await signIn("boss")];
  });
  afterAll(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); return pool.end(); });
  beforeEach(() => { ending = "succeeded"; });

  const wallet = { sendUsd: 100, channel: "wave", phoneNumber: "+220877001234", recipientName: "Binta" };
  async function payByCard(id: string) {
    await ask(awa, "post", `/transfers/${id}/payment-intent`).send({ paymentMethodId: "pm_card_visa" }).expect(200);
    const notice = JSON.stringify({ id: "evt_1", object: "event", type: "payment_intent.succeeded", data: { object: { id: `pi_${id}` } } });
    await request(api).post("/webhooks/stripe").set("content-type", "application/json").set("Stripe-Signature", new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload: notice, secret: whsec })).send(notice).expect(200);
    await vi.waitFor(async () => expect((await ask(awa, "get", `/transfers/${id}`)).body.status).toBe("PAYOUT_PENDING"));
  }
  const books = async (id: string) => Object.fromEntries((await pool.query("select account, sum(amount_cents)::int as cents from ledger_entries where transfer_id = $1 group by 1 having sum(amount_cents) <> 0", [id])).rows.map((r) => [r.account, r.cents]));

  test("nothing can be skipped on the way in", async () => {
    expect((await ask(awa, "post", "/transfers").send(wallet)).body.code).toBe("KYC_REQUIRED");
    await ask(awa, "put", "/profile").send({ firstName: "Awa", lastName: "Jallow", birthDate: "2015-01-01" }).expect(400);
    await ask(awa, "put", "/profile").send({ firstName: "Awa", lastName: "Jallow", birthDate: "1990-02-03" }).expect(204);
    await ask(awa, "post", "/kyc").send({ docType: "passport", idImage: jpeg, selfie: jpeg }).expect(201);
    expect((await ask(awa, "post", "/transfers").send(wallet)).body.code).toBe("KYC_REQUIRED");
    await ask(awa, "post", "/admin/api/kyc/awa/approve").send({ submittedAt: new Date() }).expect(403); // not by herself
    const waiting = (await ask(boss, "get", "/admin/api/kyc").expect(200)).body[0];
    await ask(boss, "post", "/admin/api/kyc/awa/approve").send({ submittedAt: waiting.submitted_at }).expect(200);
    expect((await ask(awa, "post", "/transfers").send(wallet)).body.code).toBe("PIN_NEEDED");
    await ask(awa, "put", "/pin").send({ pin: "481516" }).expect(204);
  });

  test("the card pays, the family is paid the exact amount, and the books close", async () => {
    const t = (await ask(awa, "post", "/transfers").set("Idempotency-Key", "k1").send({ ...wallet, totalCents: 1, receiveGmd: 9_999_999, status: "DELIVERED" }).expect(201)).body;
    expect(t).toMatchObject({ status: "CREATED", sendCents: 10000, receiveGmd: 100 * t.rate });
    await payByCard(t.id);
    expect(atWaychit.get(t.id)).toMatchObject({ amount: t.receiveGmd, to: "+220877001234" });
    expect(await books(t.id)).toEqual({ stripe: t.totalCents, fees: -t.feeCents, owed: -t.sendCents });
    await request(api).post("/webhooks/waychit").send({ type: "payout.succeeded", data: { id: `po_${t.id}` } }).expect(200);
    expect((await ask(awa, "get", `/transfers/${t.id}`)).body.status).toBe("DELIVERED");
    expect(await books(t.id)).toEqual({ stripe: t.totalCents, fees: -t.feeCents, paid_out: -t.sendCents });
    expect((await ask(awa, "get", "/transfers/limits")).body.leftUsd).toBe(900);
  });

  test("when the payout fails the whole card payment goes back", async () => {
    const t = (await ask(awa, "post", "/transfers").send(wallet).expect(201)).body;
    await payByCard(t.id);
    ending = "failed";
    await request(api).post("/webhooks/waychit").send({ data: { id: `po_${t.id}` } }).expect(200);
    expect((await ask(awa, "get", `/transfers/${t.id}`)).body.status).toBe("REFUNDED");
    expect(atStripe.get(`pi_${t.id}`)!.refunded).toBe(t.totalCents);
    expect(await books(t.id)).toEqual({});
  });
});
