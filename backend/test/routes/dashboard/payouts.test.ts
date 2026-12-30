import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { PayoutError } from "../../../src/clients/waychit.ts";
import { as, boss, dashboard, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("payouts made by hand", () => {
  const { told, now } = dashboard("dashboard_payouts_test");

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
});
