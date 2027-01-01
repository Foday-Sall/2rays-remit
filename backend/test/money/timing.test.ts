import { describe, expect, test, vi } from "vitest";
import { limitsOf } from "../../src/repositories/limits.ts";
import { markPaid, setByHand } from "../../src/repositories/transfers.ts";
import { ban, unban } from "../../src/repositories/signIns.ts";
import { notFound, paidRight, payouts, url } from "../helpers/payouts.ts";

describe.skipIf(!url)("ways to get money twice", () => {
  const { pool, check, service, now, add, statusOf, runPasses } = payouts("money_timing_test");
  const calls: string[] = [];
  const waychit = () => {
    calls.length = 0;
    now.answer = (method) => { calls.push(method); return method === "POST" ? [201, { data: { id: "po_1", status: "succeeded" } }] : notFound; };
  };
  const aged = (id: string, minutes: number) => pool.query(`update transfers set created_at = now() - interval '${minutes} minutes' where id = $1`, [id]);

  test("a transfer the admin is paying is never also sent or refunded", async () => {
    waychit();
    const t = await add("PAID");
    check.mockResolvedValue(paidRight(t.id));
    await service.claimByHand(t);
    await runPasses(12);
    await service.send(t);
    expect(calls).not.toContain("POST");
    expect(await statusOf(t.id)).toBe("PAID");
    await setByHand(pool, t.id, false);
    await runPasses(1);
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test("an unpaid payment is closed once the price is no longer held", async () => {
    const [young, old] = [await add("CREATED"), await add("CREATED")];
    await aged(young.id, 20);
    await aged(old.id, 31);
    await runPasses(1);
    expect(await statusOf(young.id)).toBe("CREATED");
    expect(await statusOf(old.id)).toBe("EXPIRED");
  });

  test("limits count from when the money was paid", async () => {
    await pool.query("delete from transfers");
    const t = await add("CREATED");
    await aged(t.id, 25 * 60);
    await markPaid(pool, t.id, true);
    expect((await limitsOf(pool, "u1")).dayCents).toBe(5000);
  });

  test("lifting a ban does not lift the stop for a card dispute", async () => {
    await pool.query('create table "user" (id text primary key, banned boolean, "banReason" text, "banExpires" timestamptz); create table "session" ("userId" text)');
    await pool.query(`insert into "user" (id) values ('u1')`);
    const t = await add("DELIVERED");
    await ban(pool, "u1", "check");
    await pool.query("insert into disputes (id, payment_intent_id, amount_cents, currency, reason, status, created_at) values ('dp_1', $1, 5315, 'usd', 'fraudulent', 'needs_response', now())", [t.id]);
    await unban(pool, "u1");
    expect((await pool.query("select blocked_by from blocked_users where user_id = 'u1'")).rows).toEqual([{ blocked_by: "dispute" }]);
  });
});
