import { randomUUID } from "node:crypto";
import { describe, expect, test, vi } from "vitest";
import { findTransfer } from "../../../src/repositories/transfers.ts";
import { notFound, payouts, url } from "../../helpers/payouts.ts";

describe.skipIf(!url)("trying a payout again", () => {
  const { pool, refund, service, now, add, statusOf, runPasses } = payouts("payout_retry_test");

  test("a refund that failed is tried again by the retry job", async () => {
    now.answer = (method) => (method === "POST" ? [400, { message: "Invalid phone number" }] : notFound);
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
    now.answer = () => notFound;
    const [a, b] = [await add("PAID"), await add("PAID")];
    await service.sentByHand(a, "WAVE-1");
    await expect(service.sentByHand(b, "WAVE-1")).rejects.toThrow(/already used/);
    await service.sentByHand(b, "WAVE-2");
    expect(await statusOf(b.id)).toBe("DELIVERED");
  });

  test("a queue longer than one batch is finished in one pass", async () => {
    now.answer = () => [200, { data: { id: randomUUID(), status: "succeeded" } }];
    for (let i = 0; i < 60; i++) await add("PAID");
    await service.retryStuck();
    expect((await pool.query("select count(*)::int as n from transfers where status = 'DELIVERED'")).rows[0].n).toBe(60);
  });

  test("ten failed tries, then the customer is refunded", async () => {
    let posts = 0;
    now.answer = (method) => (method === "POST" ? (posts++, [503, "down"]) : notFound);
    const t = await add("PAID");
    await runPasses(10);
    expect([posts, await statusOf(t.id), refund.mock.calls.length]).toEqual([10, "PAID", 0]);
    await runPasses(3);
    expect([posts, await statusOf(t.id), refund.mock.calls.length]).toEqual([10, "REFUNDED", 1]);
  });

  test("a payment made with a test card never sends real money, not even after the switch to a live key", async () => {
    let posts = 0;
    now.answer = (method) => (method === "POST" ? (posts++, [201, { data: { id: "po_1", status: "succeeded" } }]) : notFound);
    const t = await add("PAID", null, false);
    await service.send(t);
    await runPasses(13);
    expect([posts, await statusOf(t.id), refund.mock.calls.length]).toEqual([0, "PAID", 0]);
    await service.refundByHand((await findTransfer(pool, t.id))!);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test("after ten tries, a payout that did go out is delivered, not refunded", async () => {
    now.answer = (method) => (method === "POST" ? [503, "down"] : [200, { data: [{ id: "po_1", status: "succeeded" }] }]);
    const t = await add("PAID");
    await runPasses(11);
    expect([await statusOf(t.id), refund.mock.calls.length]).toEqual(["DELIVERED", 0]);
  });

  test("no refund while Waychit cannot tell us whether it paid", async () => {
    now.answer = () => [503, "down"];
    const t = await add("PAID");
    await runPasses(13);
    expect([await statusOf(t.id), refund.mock.calls.length]).toEqual(["PAID", 0]);
  });

  test("one broken answer does not stop the other transfers", async () => {
    const bad = await add("PAID");
    const good = await add("PAID");
    now.answer = (_m, _p, body) => (body?.clientReference === bad.id ? [200, "<html>oops</html>"] : [201, { data: { id: "po_2", status: "succeeded" } }]);
    await service.retryStuck().catch(() => {});
    expect(await statusOf(good.id)).toBe("DELIVERED");
    expect(await statusOf(bad.id)).toBe("PAID");
  });
});
