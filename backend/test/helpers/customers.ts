import type { Express } from "express";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import type { Payments } from "../../src/clients/stripe.ts";
import type { PayoutClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { payoutService } from "../../src/services/payouts/payout.ts";
import { givePin } from "./givePin.ts";

export const url = process.env.TEST_DATABASE_URL;
export const wallet = { sendUsd: 50, channel: "wave", phoneNumber: "+220877001234", recipientName: "Binta" };

// An API with two customers, u1 and u2. Each test file has its own schema, so files can run side by side.
export function customers(schema: string) {
  const pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
  const quiet = { warn() {}, error() {} } as unknown as Console;
  const refunds: string[] = [], mails: string[] = [];
  const now = {} as { payout: PayoutClient; api: Express; service: ReturnType<typeof payoutService> };
  const payments: Payments = {
    createPaymentIntent: async (t) => ({ id: `pi_${t.id.slice(0, 8)}`, clientSecret: "secret_x" }),
    check: async (pi) => {
      const { rows } = await pool.query("select id, total_cents from transfers where stripe_payment_intent_id = $1", [pi]);
      return { status: "succeeded", amountCents: Number(rows[0].total_cents), currency: "usd", transferId: rows[0].id, feeCents: null, live: true, refundedCents: 0, disputed: false };
    },
    closeUnpaid: vi.fn(async () => "canceled"),
    refund: async (t) => { refunds.push(t.id); }, recentRefunds: async () => ({ failed: [], done: [] }),
    list: async () => ({ payments: [], next: null }), balance: vi.fn(), dispute: vi.fn(), recentDisputes: async () => [],
    verifyWebhook: (payload, sig) => (sig === "good" ? JSON.parse(payload) : null),
  };

  const create = (user = "u1", body: object = wallet) => request(now.api).post("/transfers").set("x-user", user).send(body);
  async function pay(id: string) {
    await request(now.api).post(`/transfers/${id}/payment-intent`).set("x-user", "u1").send({ paymentMethodId: "pm_1" });
    const { rows } = await pool.query("select stripe_payment_intent_id as pi from transfers where id = $1", [id]);
    await request(now.api).post("/webhooks/stripe").set("Stripe-Signature", "good").set("content-type", "application/json")
      .send(JSON.stringify({ type: "payment_intent.succeeded", paymentIntentId: rows[0].pi }));
    await new Promise((done) => setTimeout(done, 100)); // Stripe is answered before the payout goes out
  }
  const statusOf = async (id: string) => (await pool.query("select status from transfers where id = $1", [id])).rows[0].status;
  const startPaying = (id: string, user = "u1") => request(now.api).post(`/transfers/${id}/payment-intent`).set("x-user", user).send({ paymentMethodId: "pm_1" });

  beforeAll(async () => {
    await pool.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
    await migrate(pool);
    await pool.query('create table "user" (id text primary key, email text)');
    await pool.query('create table "session" (id text primary key, "userId" text)');
    await givePin(pool, "u1", "u2");
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ('u1', 'Awa', 'Jallow', '1990-02-03'), ('u2', 'Modou', 'Sarr', '1990-02-03')");
  });
  afterAll(() => pool.end());
  beforeEach(async () => {
    refunds.length = 0;
    await pool.query("delete from transfers");
    now.payout = { send: vi.fn(async () => ({ id: "po_1", status: "pending" })), get: vi.fn(async () => ({ id: "po_1", status: "succeeded" })), findByTransfer: vi.fn(async () => null) };
    mails.length = 0;
    now.service = payoutService(pool, payments, now.payout, quiet, undefined, (user, m) => void mails.push(`${user}: ${m.subject}`));
    now.api = createApp({
      pool, payments, payouts: now.service, requirePhoneVerified: true,
      getUser: async (h) => (h["x-user"] ? { id: String(h["x-user"]), phoneVerified: h["x-phone"] !== "no", freshSignIn: true } : null),
    });
  });

  return { pool, payments, refunds, mails, now, create, pay, statusOf, startPaying };
}
