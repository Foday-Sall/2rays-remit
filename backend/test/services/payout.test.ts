import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { waychitClient } from "../../src/clients/waychit.ts";
import { migrate } from "../../src/db/migrate.ts";
import { findTransfer } from "../../src/repositories/transfers.ts";
import { payoutService } from "../../src/services/payout.ts";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("payouts when things go wrong", () => {
  // Its own schema, so test files can run side by side.
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=payout_test" });
  const quiet = { warn() {}, error() {} } as unknown as Console;
  const refund = vi.fn(async () => {});
  const check = vi.fn();
  const said: string[] = [];
  const service = payoutService(pool, { refund, check } as any, waychitClient("https://waychit.test", "k"), quiet, (text) => said.push(text));
  const paidRight = (id: string) => ({ status: "succeeded", amountCents: 5315, currency: "usd", transferId: id, feeCents: 184, live: true });

  let answer: (method: string, path: string, body?: any) => [number, unknown];
  const add = async (status: string, payoutId: string | null = null, live = true) => {
    const id = randomUUID();
    await pool.query(
      `insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, phone_number, stripe_payment_intent_id, payout_id, live, updated_at)
       values ($1::uuid, 'u1', $2, 5000, 315, 5315, 3600, 72, 'wave', '+220877001234', $1::text, $3, $4, now() - interval '5 minutes')`, [id, status, payoutId, live]);
    return (await findTransfer(pool, id))!;
  };
  const statusOf = async (id: string) => (await findTransfer(pool, id))!.status;
  const notFound: [number, unknown] = [404, { success: false }];

  beforeAll(async () => {
    await pool.query("drop schema if exists payout_test cascade");
    await pool.query("create schema payout_test");
    await migrate(pool);
  });
  afterAll(() => pool.end());
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(async () => {
    refund.mockReset().mockResolvedValue(undefined);
    said.length = 0;
    await pool.query("delete from transfers");
    vi.stubGlobal("fetch", async (u: string, init: RequestInit = {}) => {
      const [status, body] = answer(init.method ?? "GET", u.replace("https://waychit.test", ""), init.body && JSON.parse(String(init.body)));
      return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
    });
  });

  test.each([401, 403])("a %i from Waychit (our key is wrong) does not refund the customer", async (status) => {
    answer = () => [status, { message: "API key" }];
    const t = await add("PAID");
    await service.send(t);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(t.id)).toBe("PAID");
  });

  test.each([[409, "Idempotency key reused"], [400, "Duplicate clientReference"]])("%i %s: the payout already went out, so no refund on top", async (status, message) => {
    answer = (method) => (method === "POST" ? [status, { message }] : [200, { data: { id: "po_1", status: "succeeded" } }]);
    const t = await add("PAID");
    await service.send(t);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test("a refused destination with no payout on record is refunded", async () => {
    answer = (method) => (method === "POST" ? [400, { message: "Invalid phone number" }] : notFound);
    const t = await add("PAID");
    await service.send(t);
    expect(refund).toHaveBeenCalledTimes(1);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test("a payout reversed after delivery refunds the customer", async () => {
    answer = () => [200, { data: { id: "po_1", status: "reversed" } }];
    const t = await add("DELIVERED", "po_1");
    await service.checkPayout("po_1");
    expect(refund).toHaveBeenCalledTimes(1);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test("a refund that failed is tried again by the retry job", async () => {
    answer = (method) => (method === "POST" ? [400, { message: "Invalid phone number" }] : notFound);
    refund.mockRejectedValueOnce(new Error("Stripe is down"));
    const t = await add("PAID");
    await service.send(t);
    await pool.query("update transfers set updated_at = now() - interval '5 minutes'");
    await service.retryStuck();
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test("while Waychit is still paying, an admin can neither pay by hand nor refund", async () => {
    let finish = () => {};
    const slow = new Promise<void>((done) => { finish = done; });
    vi.stubGlobal("fetch", async (_u: string, init: RequestInit = {}) => {
      if (init.method !== "POST") return new Response("{}", { status: 404 });
      await slow;
      return new Response(JSON.stringify({ data: { id: "po_1", status: "succeeded" } }));
    });
    const t = await add("PAID");
    const paying = service.send(t);
    await vi.waitFor(async () => expect((await pool.query("select held_until from transfers")).rows[0].held_until).not.toBeNull());
    await expect(service.sentByHand(t, "WAVE-1")).rejects.toThrow(/being sent right now/);
    await expect(service.refundByHand(t)).rejects.toThrow(/being sent right now/);
    expect(await service.send(t)).toBe(false);
    finish();
    expect(await paying).toBe(true);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test("a payment by hand that is refused can be tried again at once", async () => {
    answer = () => notFound;
    const [a, b] = [await add("PAID"), await add("PAID")];
    await service.sentByHand(a, "WAVE-1");
    await expect(service.sentByHand(b, "WAVE-1")).rejects.toThrow(/already used/);
    await service.sentByHand(b, "WAVE-2");
    expect(await statusOf(b.id)).toBe("DELIVERED");
  });

  test("a queue longer than one batch is finished in one pass", async () => {
    answer = () => [200, { data: { id: randomUUID(), status: "succeeded" } }];
    for (let i = 0; i < 60; i++) await add("PAID");
    await service.retryStuck();
    expect((await pool.query("select count(*)::int as n from transfers where status = 'DELIVERED'")).rows[0].n).toBe(60);
  });

  test("an answer that cannot be read never leads to a refund", async () => {
    for (const body of [{}, { data: {} }, { data: { payouts: [] } }, { data: { id: "po_1", status: "succeeded", clientReference: "someone-else" } }]) {
      answer = (method) => (method === "POST" ? [409, { message: "Idempotency key reused" }] : [200, body]);
      const t = await add("PAID");
      await service.send(t);
      expect(await statusOf(t.id)).toBe("PAID");
    }
    expect(refund).not.toHaveBeenCalled();
  });

  describe("payouts an admin made by hand", () => {
    const byHand = async (status: string, payoutId: string | null, age = "20 minutes") => {
      const id = randomUUID();
      await pool.query(
        `insert into admin_payouts (id, channel, phone_number, amount_gmd, status, payout_id, created_by, created_at, updated_at)
         values ($1, 'wave', '+220877001234', 500, $2, $3, 'boss', now() - $4::interval, now() - interval '5 minutes')`, [id, status, payoutId, age]);
      return async () => (await pool.query("select status, payout_id, error from admin_payouts where id = $1", [id])).rows[0];
    };
    beforeEach(() => pool.query("delete from admin_payouts"));

    test("one that timed out is followed to its end and told once", async () => {
      const look = await byHand("unknown", null);
      answer = () => [200, { data: { id: "po_7", status: "succeeded" } }];
      await service.retryStuck();
      await service.checkPayout("po_7");
      expect(await look()).toMatchObject({ status: "succeeded", payout_id: "po_7" });
      expect(said).toEqual(["A payout made by hand arrived\nD 500 to wave ...234"]);
    });

    test("one Waychit never got is closed only after ten minutes, so it cannot be paid twice", async () => {
      const [fresh, old] = [await byHand("sending", null, "3 minutes"), await byHand("sending", null)];
      answer = () => notFound;
      await service.retryStuck();
      expect([(await fresh()).status, (await old()).status]).toEqual(["sending", "failed"]);
    });

    test("while Waychit cannot be asked nothing is concluded", async () => {
      const look = await byHand("unknown", null);
      answer = () => [503, "down"];
      await service.retryStuck();
      expect((await look()).status).toBe("unknown");
    });
  });

  const runPasses = async (n: number) => {
    for (let i = 0; i < n; i++) {
      await pool.query("update transfers set updated_at = now() - interval '5 minutes', held_until = held_until - interval '5 minutes'");
      await service.retryStuck();
    }
  };

  test("ten failed tries, then the customer is refunded", async () => {
    let posts = 0;
    answer = (method) => (method === "POST" ? (posts++, [503, "down"]) : notFound);
    const t = await add("PAID");
    await runPasses(10);
    expect([posts, await statusOf(t.id), refund.mock.calls.length]).toEqual([10, "PAID", 0]);
    await runPasses(3);
    expect([posts, await statusOf(t.id), refund.mock.calls.length]).toEqual([10, "REFUNDED", 1]);
  });

  test("a payment made with a test card never sends real money, not even after the switch to a live key", async () => {
    let posts = 0;
    answer = (method) => (method === "POST" ? (posts++, [201, { data: { id: "po_1", status: "succeeded" } }]) : notFound);
    const t = await add("PAID", null, false);
    await service.send(t);
    await runPasses(13);
    expect([posts, await statusOf(t.id), refund.mock.calls.length]).toEqual([0, "PAID", 0]);
    await service.refundByHand((await findTransfer(pool, t.id))!);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test.each([true, false])("whether a payment was live is taken from Stripe (%s)", async (live) => {
    const t = await add("CREATED", null, !live);
    check.mockResolvedValue({ ...paidRight(t.id), live });
    expect((await service.confirmPaid(t.id))!.live).toBe(live);
  });

  test("after ten tries, a payout that did go out is delivered, not refunded", async () => {
    answer = (method) => (method === "POST" ? [503, "down"] : [200, { data: [{ id: "po_1", status: "succeeded" }] }]);
    const t = await add("PAID");
    await runPasses(11);
    expect([await statusOf(t.id), refund.mock.calls.length]).toEqual(["DELIVERED", 0]);
  });

  test("no refund while Waychit cannot tell us whether it paid", async () => {
    answer = () => [503, "down"];
    const t = await add("PAID");
    await runPasses(13);
    expect([await statusOf(t.id), refund.mock.calls.length]).toEqual(["PAID", 0]);
  });

  test("every step is written to the history", async () => {
    const t = await add("CREATED");
    check.mockResolvedValue(paidRight(t.id));
    await service.confirmPaid(t.id);
    answer = () => [400, "Insufficient balance"];
    await service.send(t);
    answer = () => [201, { data: { id: "po_1", status: "succeeded" } }];
    await service.send(t);
    const { rows } = await pool.query("select source, event, detail from transfer_events where transfer_id = $1 order by id", [t.id]);
    expect(rows.map((r) => [r.source, r.event, r.detail])).toEqual([
      ["app", "CREATED", null], ["stripe", "PAID", t.id], ["waychit", "TRY_FAILED", "Try 1: Insufficient balance"], ["waychit", "DELIVERED", "po_1"],
    ]);
  });

  test("one broken answer does not stop the other transfers", async () => {
    const bad = await add("PAID");
    const good = await add("PAID");
    answer = (_m, _p, body) => (body?.clientReference === bad.id ? [200, "<html>oops</html>"] : [201, { data: { id: "po_2", status: "succeeded" } }]);
    await service.retryStuck().catch(() => {});
    expect(await statusOf(good.id)).toBe("DELIVERED");
    expect(await statusOf(bad.id)).toBe("PAID");
  });

  test("a late 'pending' answer never undoes a delivered transfer", async () => {
    const t = await add("PAYOUT_PENDING", "po_1");
    await service.apply(t, "succeeded");
    await service.apply(t, "pending");
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test.each([["amountCents", 100], ["currency", "gmd"], ["transferId", "someone-else"], ["status", "processing"]])("a payment with the wrong %s is not trusted", async (field, value) => {
    const t = await add("CREATED");
    check.mockResolvedValue({ ...paidRight(t.id), [field]: value });
    expect(await service.confirmPaid(t.id)).toBeNull();
    expect(await statusOf(t.id)).toBe("CREATED");
  });

  test("the owner is told once about each payment and delivery, without the full number", async () => {
    const t = await add("CREATED");
    check.mockResolvedValue(paidRight(t.id));
    answer = () => [201, { data: { id: "po_1", status: "succeeded" } }];
    await service.send((await service.confirmPaid(t.id))!);
    expect(await service.confirmPaid(t.id)).toBeNull();
    expect(said).toHaveLength(2);
    expect(said[0]).toMatch(/^Payment received\n\$53\.15 paid, D 3600 to wave \.\.\.234\n[^]*Stripe took \$1\.84$/);
    expect(said[1]).toMatch(/^Delivered/);
    expect(said.join()).not.toContain("877001234");
  });

  test("an empty Waychit balance is reported once, not every 2 minutes", async () => {
    answer = () => [400, { message: "Insufficient balance" }];
    await add("PAID");
    await runPasses(3);
    expect(said).toHaveLength(1);
    expect(said[0]).toContain("Insufficient balance");
  });

  test("a bank payout names the bank", async () => {
    let sent: any;
    answer = (_m, _p, body) => { sent = body; return [201, { data: { id: "po_1", status: "pending" } }]; };
    const t = await add("PAID");
    await service.send({ ...t, channel: "bank", accountNumber: "1234567890", bankName: "Orabank" });
    expect(sent).toMatchObject({ channel: "bank", destination: { accountNumber: "1234567890" }, metadata: { bank: "Orabank" } });
  });

  test("the request matches the Waychit docs", async () => {
    let sent: any;
    answer = (_m, path, body) => { sent = { path, body }; return [201, { data: { id: "po_1", status: "pending" } }]; };
    const t = await add("PAID");
    await service.send(t);
    expect(sent).toEqual({ path: "/v1/payouts", body: { channel: "wave", amount: 3600, destination: { phoneNumber: "+220877001234" }, clientReference: t.id, reason: "2Rays Remit transfer" } });
  });
});
