import { describe, expect, test } from "vitest";
import { setStatus } from "../../src/repositories/transfers.ts";
import { notFound, payouts, url } from "../helpers/payouts.ts";

describe.skipIf(!url)("the ledger", () => {
  const { pool, service, now, add, runPasses, statusOf } = payouts("money_ledger_test");

  const books = async (id: string) => {
    const { rows } = await pool.query("select account, sum(amount_cents)::int as cents from ledger_entries where transfer_id = $1 group by account having sum(amount_cents) <> 0 order by account", [id]);
    return Object.fromEntries(rows.map((r) => [r.account, r.cents]));
  };
  const offBalance = async () => (await pool.query("select transfer_id, created_at from ledger_entries group by 1, 2 having sum(amount_cents) <> 0")).rows;

  test("a delivered transfer leaves the fee with us and the rest paid out", async () => {
    const t = await add("PAID");
    expect(await books(t.id)).toEqual({ fees: -315, owed: -5000, stripe: 5315 });
    now.answer = () => [200, { data: { id: "po_1", status: "succeeded" } }];
    await service.send(t);
    expect(await books(t.id)).toEqual({ fees: -315, paid_out: -5000, stripe: 5315 });
    expect(await offBalance()).toEqual([]);
  });

  test("a refused payout gives everything back, and nothing is left over", async () => {
    const t = await add("PAID");
    now.answer = (method) => (method === "POST" ? [400, "Invalid phone"] : notFound);
    await service.send(t);
    expect(await statusOf(t.id)).toBe("REFUNDED");
    expect(await books(t.id)).toEqual({});
    expect(await offBalance()).toEqual([]);
  });

  test("a payout that comes back after delivery is undone too", async () => {
    const t = await add("DELIVERED", "po_back");
    now.answer = () => [200, { data: { id: "po_back", status: "reversed" } }];
    await service.checkPayout("po_back");
    expect(await books(t.id)).toEqual({});
  });

  test("nothing is written for a transfer that was never paid", async () => {
    const t = await add("CREATED");
    await setStatus(pool, t.id, "EXPIRED");
    expect(await books(t.id)).toEqual({});
  });

  test("a mixed day adds up: what Stripe holds is what we owe, earned and paid out", async () => {
    const all = await Promise.all(["PAID", "PAID", "PAYOUT_PENDING", "PAYOUT_FAILED", "CREATED"].map((s, i) => add(s, s === "PAYOUT_PENDING" ? `po_${i}` : null)));
    now.answer = (method, path) => (method === "POST" ? [200, { data: { id: `po_${Math.random()}`, status: "pending" } }] : [200, { data: { id: path.split("/").at(-1), status: "succeeded" } }]);
    await runPasses(3);
    const { rows: [sum] } = await pool.query("select sum(amount_cents)::int as off, (sum(amount_cents) filter (where account = 'stripe'))::int as held from ledger_entries");
    const kept = (await Promise.all(all.map((t) => statusOf(t.id)))).filter((s) => s === "DELIVERED").length;
    expect(sum).toEqual({ off: 0, held: kept * 5315 });
  });

  test("the API's own login cannot write in it", async () => {
    await pool.query("do $$ begin if not exists (select 1 from pg_roles where rolname = 'ledger_reader') then create role ledger_reader; end if; end $$");
    await pool.query("grant usage on schema money_ledger_test to ledger_reader; grant select, insert, update, delete on all tables in schema money_ledger_test to ledger_reader; revoke insert, update, delete on ledger_entries from ledger_reader");
    const t = await add("PAID"), db = await pool.connect();
    try {
      await db.query("set role ledger_reader");
      await db.query("update transfers set status = 'DELIVERED' where id = $1", [t.id]);
      await expect(db.query("insert into ledger_entries (transfer_id, status, account, amount_cents) values ($1, 'PAID', 'fees', 1)", [t.id])).rejects.toThrow("permission denied");
    } finally {
      await db.query("reset role");
      db.release();
    }
    expect(await books(t.id)).toEqual({ fees: -315, paid_out: -5000, stripe: 5315 });
  });
});
