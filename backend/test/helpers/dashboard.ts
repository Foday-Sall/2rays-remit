import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import type { Payments } from "../../src/clients/stripe.ts";
import type { PayoutClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { disputeService } from "../../src/services/payments/disputes.ts";
import { payoutService } from "../../src/services/payouts/payout.ts";
import { jpeg as photo } from "./photos.ts";
import { vault } from "../../src/services/security/vault.ts";

import { givePin } from "./givePin.ts";
export const url = process.env.TEST_DATABASE_URL;
export const jpeg = photo();
export const quiet = { warn() {}, error() {} } as unknown as Console;
export const boss = { "x-user": "boss" };
export const as = (user: string) => ({ "x-user": user });

// An API with one customer (u1) and one admin (boss). Each test file has its own schema, so files can run side by side.
export function dashboard(schema: string) {
  const pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
  const refunds: string[] = [], mails: string[] = [], told: string[] = [];
  const now = { bank: { status: "needs_response" }, payout: {} as PayoutClient, api: {} as ReturnType<typeof createApp> }; // bank: what Stripe says about the dispute

  const dispute = async (id: string) => ({ id, paymentIntentId: "pi_bad", amountCents: 5200, currency: "usd", reason: "fraudulent", dueBy: "2027-01-08T00:00:00.000Z", createdAt: "2026-12-30T00:00:00.000Z", ...now.bank });
  const payments = {
    check: async (pi: string | null) => {
      const { rows: [t] } = await pool.query("select id, total_cents from transfers where stripe_payment_intent_id is not distinct from $1 order by created_at desc limit 1", [pi]);
      return { status: "succeeded", amountCents: Number(t.total_cents), currency: "usd", transferId: t.id, feeCents: null, live: true, refundedCents: 0, disputed: false };
    },
    refund: async (t: { id: string }) => void refunds.push(t.id), dispute, recentDisputes: async () => [await dispute("dp_1")],
    verifyWebhook: (payload: string, sig: string) => (sig === "good" ? JSON.parse(payload) : null),
    list: vi.fn(async () => ({ next: "ch_1", payments: [{ id: "ch_1", paymentIntentId: "pi_bad", status: "succeeded", amountCents: 5200 }, { id: "ch_2", paymentIntentId: null, status: "failed", amountCents: 100 }] })),
    balance: vi.fn(async () => ({ test: true, availableCents: 1, pendingCents: 2, payouts: [] })),
  } as unknown as Payments;
  const disputes = disputeService(pool, payments, (text) => void told.push(text));
  const paidTransfer = async (live = true) => {
    const id = crypto.randomUUID();
    await pool.query("insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, live) values ($1, 'u1', 'PAID', 5000, 200, 5200, 3600, 72, 'wave', '+220877001234', $2)", [id, live]);
    return id;
  };
  const statusOf = async (id: string) => (await pool.query("select status, payout_id from transfers where id = $1", [id])).rows[0];
  const sendIds = (user: string, idImage = jpeg) => request(now.api).post("/kyc").set(as(user)).send({ docType: "passport", idImage, selfie: jpeg });
  // Approves the photos that are there now, as an admin who just looked at them does.
  const approveId = async (user: string) => {
    const { rows } = await pool.query("select submitted_at from kyc_submissions where user_id = $1", [user]);
    return request(now.api).post(`/admin/api/kyc/${user}/approve`).set(boss).send({ submittedAt: rows[0].submitted_at });
  };
  const send = (user: string) => request(now.api).post("/transfers").set(as(user)).send({ sendUsd: 50, channel: "wave", phoneNumber: "+220877001234" });
  const setLimits = (user: string, body: object) => request(now.api).put(`/admin/api/customers/${user}/limits`).set(boss).send(body);

  beforeAll(async () => {
    await pool.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
    await pool.query('create table "user" (id text primary key, name text, email text, "emailVerified" boolean, "createdAt" timestamptz not null default now())');
    await pool.query('create table "session" (id text primary key, token text, "userId" text, "createdAt" timestamptz default now(), "updatedAt" timestamptz default now(), "expiresAt" timestamptz, "ipAddress" text, "userAgent" text); create table "account" ("userId" text, "providerId" text, "accessToken" text)');
    await pool.query(`insert into "user" (id, email) values ('u1', 'awa@example.com'), ('boss', 'boss@example.com')`);
    await migrate(pool);
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ('u1', 'Awa', 'Jallow', '1990-02-03')");
  });
  afterAll(() => pool.end());
  beforeEach(async () => {
    refunds.length = 0;
    mails.length = told.length = 0;
    now.bank = { status: "needs_response" };
    await pool.query("delete from disputes; delete from customer_limits; update pricing_settings set max_payout_gmd = 10000, daily_payout_gmd = 200000, block_on_dispute = true");
    await givePin(pool, "u1", "u2", "u3", "u9");
    await pool.query("delete from transfers; delete from kyc_submissions; delete from blocked_users; delete from admin_payouts; delete from admin_audit");
    now.payout = { send: vi.fn(async () => ({ id: "po_9", status: "succeeded" })), get: vi.fn(), findByTransfer: vi.fn(async () => null) } as unknown as PayoutClient;
    const notify = (user: string, m: { subject: string }) => void mails.push(`${user}: ${m.subject}`);
    now.api = createApp({
      pool, payments, payouts: payoutService(pool, payments, now.payout, quiet, undefined, notify), waychit: now.payout, notify, disputes, tell: (text) => void told.push(text),
      vault: vault("11".repeat(32)), adminEmails: ["boss@example.com"],
      getUser: async (h) => (h["x-user"] ? {
        id: String(h["x-user"]), phoneVerified: true, emailVerified: h["x-unproven"] !== "yes",
        email: h["x-user"] === "boss" ? "Boss@example.com" : "awa@example.com", signedInAt: h["x-stale"] ? 0 : Date.now(),
      } : null),
    });
  });

  return { pool, payments, disputes, refunds, mails, told, now, paidTransfer, statusOf, sendIds, approveId, send, setLimits };
}
