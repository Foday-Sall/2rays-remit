import { describe, expect, test, vi } from "vitest";
import { PayoutError } from "../../../src/clients/waychit.ts";
import { payByHand } from "../../../src/services/payouts/payByHand.ts";
import { notFound, paidRight, payouts, url } from "../../helpers/payouts.ts";

describe.skipIf(!url)("Stripe is asked again right before the money leaves", () => {
  const { pool, refund, check, said, service, now, add, statusOf, runPasses } = payouts("payout_still_paid_test");
  const calls: string[] = [];
  const waychitSays = (send: [number, unknown], found: [number, unknown] = notFound) => {
    calls.length = 0;
    now.answer = (method) => { calls.push(method); return method === "POST" ? send : found; };
  };
  const ok: [number, unknown] = [201, { data: { id: "po_1", status: "succeeded" } }];

  test("a paid transfer is checked, then sent", async () => {
    waychitSays(ok);
    const t = await add("PAID");
    await service.send(t);
    expect(check).toHaveBeenCalledWith(t.id);
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test.each([
    ["not paid", { status: "processing" }], ["a smaller amount", { amountCents: 100 }], ["another currency", { currency: "gmd" }],
    ["another transfer's payment", { transferId: "other" }], ["disputed", { disputed: true }],
  ])("%s: nothing is sent or refunded, and the owner is told once", async (_name, wrong) => {
    waychitSays(ok);
    const t = await add("PAID");
    check.mockResolvedValue({ ...paidRight(t.id), ...wrong });
    await runPasses(12);
    expect(calls).toEqual([]);
    expect(refund).not.toHaveBeenCalled();
    expect(await statusOf(t.id)).toBe("PAID");
    expect(said).toHaveLength(1);
  });

  test("refunded in Stripe while it waited: never sent", async () => {
    waychitSays([503, "down"]);
    const t = await add("PAID");
    await service.send(t);
    waychitSays(ok);
    check.mockResolvedValue({ ...paidRight(t.id), refundedCents: 5315 });
    await runPasses(2);
    expect(calls).toEqual(["GET"]);
    expect(await statusOf(t.id)).toBe("REFUNDED");
  });

  test("refunded in Stripe, but the payout had already gone out: shown as delivered", async () => {
    waychitSays(ok, [200, { data: { id: "po_1", status: "succeeded" } }]);
    const t = await add("PAID");
    check.mockResolvedValue({ ...paidRight(t.id), refundedCents: 5315 });
    await service.send(t);
    expect(calls).toEqual(["GET"]);
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test("a rejected ID sent again is still held, even after an earlier \"send it\"", async () => {
    waychitSays(ok);
    const t = await add("PAID");
    const kyc = (status: string) => pool.query(
      `insert into kyc_submissions (user_id, doc_type, id_image, selfie, status, submitted_at) values ($1, 'passport', 'x', 'x', $2, now())
       on conflict (user_id) do update set status = $2, submitted_at = now()`, [t.userId, status]);
    await pool.query("update transfers set approved_at = now() - interval '1 minute' where id = $1", [t.id]);
    await kyc("pending");
    await service.send(t);
    expect(calls).toEqual([]);
    expect(await statusOf(t.id)).toBe("PAID");
    await kyc("approved");
    await runPasses(2);
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test("while Stripe cannot be asked it waits, then goes once", async () => {
    waychitSays(ok);
    const t = await add("PAID");
    check.mockRejectedValue(new Error("down"));
    await runPasses(12);
    expect(calls).toEqual([]);
    expect(await statusOf(t.id)).toBe("PAID");
    check.mockResolvedValue(paidRight(t.id));
    await runPasses(2);
    expect(calls).toEqual(["POST"]);
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });
});

describe("a hand-made payout Waychit refuses", () => {
  const p = { id: "p1", channel: "wave", phone_number: "+220877001234", amount_gmd: "500" } as any;
  const pay = (status: number, findByTransfer: () => Promise<any>) => payByHand({ send: vi.fn(async () => { throw new PayoutError(status, "Refused"); }), findByTransfer } as any, p);

  test.each([400, 409])("%i: an earlier payout is found, so it is not called failed", async (status) => {
    expect(await pay(status, async () => ({ id: "po_1", status: "succeeded" }))).toEqual({ status: "succeeded", payoutId: "po_1", error: null });
  });
  test("no earlier payout means it failed", async () => {
    expect((await pay(400, async () => null)).status).toBe("failed");
  });
  test("when Waychit cannot be asked, it is unknown and gets followed", async () => {
    expect((await pay(400, async () => { throw new PayoutError(null, "timeout"); })).status).toBe("unknown");
  });
});
