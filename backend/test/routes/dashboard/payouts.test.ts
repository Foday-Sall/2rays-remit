import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { PayoutError } from "../../../src/clients/waychit.ts";
import { claimPayout } from "../../../src/repositories/adminPayouts.ts";
import { as, boss, dashboard, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("payouts made by hand", () => {
  const { pool, told, now } = dashboard("dashboard_payouts_test");

  test("a hand-made payout goes once, however often the button is pressed, and stays under the limit", async () => {
    const body = { id: crypto.randomUUID(), channel: "afrimoney", phoneNumber: "+220877001234", amountGmd: 500 };
    const post = (b: object) => request(now.api).post("/admin/api/payouts").set(boss).send(b);
    expect((await post(body).expect(200)).body.status).toBe("succeeded");
    await post(body).expect(200);
    expect(now.payout.send).toHaveBeenCalledTimes(1);
    expect(told).toEqual(["Payout by hand from boss@example.com\nD 500 to afrimoney ...234\nWaychit says: succeeded"]);
    await post({ ...body, amountGmd: 600 }).expect(400);
    await post({ ...body, id: crypto.randomUUID(), amountGmd: 20000 }).expect(400);
    await request(now.api).post("/admin/api/payouts").set(as("u1")).send(body).expect(403);
  });

  test("a bank payout needs only the account number and goes once", async () => {
    const body = { id: crypto.randomUUID(), channel: "bank", accountNumber: "001234567890", amountGmd: 700 };
    const post = (b: object) => request(now.api).post("/admin/api/payouts").set(boss).send(b);
    expect((await post({ ...body, accountNumber: "12ab" })).body.error).toBe("Enter a valid account number.");
    expect((await post(body).expect(200)).body).toMatchObject({ status: "succeeded", account_number: "001234567890", phone_number: null });
    await post(body).expect(200);
    await post({ ...body, accountNumber: "999999999999" }).expect(400);
    expect(now.payout.send).toHaveBeenCalledTimes(1);
    expect(vi.mocked(now.payout.send).mock.calls[0][0]).toMatchObject({ channel: "bank", accountNumber: "001234567890", receiveGmd: 700 });
    expect(told).toEqual(["Payout by hand from boss@example.com\nD 700 to bank ...890\nWaychit says: succeeded"]);
  });

  test("a Zelle payment is written down and pays out once", async () => {
    const zelle = { channel: "wave", phoneNumber: "+220877001234", amountGmd: 3400, paidBy: "zelle", receivedUsd: "50", senderName: "Awa Jallow", paymentRef: "BACabc123" };
    const post = (b: object) => request(now.api).post("/admin/api/payouts").set(boss).send({ id: crypto.randomUUID(), ...b });
    expect((await post({ ...zelle, paymentRef: "" })).body.error).toBe("Enter the Zelle confirmation number.");
    expect((await post({ ...zelle, senderName: "" })).body.error).toMatch(/name of the person/);
    expect((await post({ ...zelle, receivedUsd: undefined })).body.error).toMatch(/dollars you received/);
    // Waychit refuses the first try, so the same Zelle payment may be used again.
    vi.mocked(now.payout.send).mockRejectedValueOnce(new PayoutError(400, "Insufficient balance"));
    const id = crypto.randomUUID();
    expect((await post({ ...zelle, id })).body.status).toBe("failed");
    expect((await post(zelle)).body).toMatchObject({ status: "succeeded", paid_by: "zelle", received_cents: "5000", sender_name: "Awa Jallow" });
    expect((await post({ ...zelle, paymentRef: "bacABC123" })).body.error).toMatch(/already used/);
    expect((await post({ ...zelle, id })).body.error).toMatch(/Start a new one/);
    expect(now.payout.send).toHaveBeenCalledTimes(2);
  });

  test("a hand-made payout that is still going is finished by Waychit's notice", async () => {
    vi.mocked(now.payout.send).mockResolvedValueOnce({ id: "po_slow", status: "pending" });
    await request(now.api).post("/admin/api/payouts").set(boss).send({ id: crypto.randomUUID(), channel: "wave", phoneNumber: "+220877001234", amountGmd: 100 }).expect(200);
    vi.mocked(now.payout.get).mockResolvedValueOnce({ id: "po_slow", status: "succeeded" });
    await request(now.api).post("/webhooks/waychit").send({ data: { id: "po_slow" } }).expect(200);
    expect((await request(now.api).get("/admin/api/payouts").set(boss)).body[0].status).toBe("succeeded");
  });

  test("payouts made together cannot pass the 24 hour total, and a refused one does not count", async () => {
    const post = (amountGmd: number, id: string = crypto.randomUUID()) => request(now.api).post("/admin/api/payouts").set(boss).send({ id, channel: "wave", phoneNumber: "+220877001234", amountGmd });
    await pool.query("update pricing_settings set daily_payout_gmd = 12000");
    vi.mocked(now.payout.send).mockImplementation(async () => ({ id: `po_${crypto.randomUUID()}`, status: "succeeded" }));
    vi.mocked(now.payout.send).mockRejectedValueOnce(new PayoutError(400, "Insufficient balance"));
    expect((await post(9000)).body.status).toBe("failed");
    const all = await Promise.all([post(5000), post(5000), post(5000), post(5000)]);
    expect(all.map((r) => r.status).sort()).toEqual([200, 200, 400, 400]);
    const id = crypto.randomUUID();
    await post(2000, id).expect(200);
    await post(2000, id).expect(200);
    expect((await post(1)).body.error).toBe("Payouts by hand can total D 12,000 in 24 hours. D 0 is left.");
    expect(now.payout.send).toHaveBeenCalledTimes(4);
  });

  test("a payout that is over, or being sent, cannot be taken again", async () => {
    const id = crypto.randomUUID();
    await pool.query("insert into admin_payouts (id, channel, phone_number, amount_gmd, status, created_by, updated_at) values ($1, 'wave', '+220877001234', 100, 'sending', 'boss', 'epoch')", [id]);
    expect([await claimPayout(pool, id), await claimPayout(pool, id)]).toEqual([true, false]);
    for (const [status, free] of [["succeeded", false], ["failed", false], ["reversed", false], ["unknown", true]] as const) {
      await pool.query("update admin_payouts set status = $2 where id = $1", [id, status]);
      expect([status, await claimPayout(pool, id)]).toEqual([status, free]);
    }
  });

  test("the same payout pressed many times at once is sent once", async () => {
    const body = { id: crypto.randomUUID(), channel: "wave", phoneNumber: "+220877001234", amountGmd: 100 };
    const answers = await Promise.all(Array.from({ length: 8 }, () => request(now.api).post("/admin/api/payouts").set(boss).send(body)));
    expect(now.payout.send).toHaveBeenCalledTimes(1);
    expect(answers.filter((r) => r.status === 200).length).toBeGreaterThan(0);
    expect(answers.every((r) => r.status === 200 || /being sent right now/.test(r.body.error))).toBe(true);
  });
});
