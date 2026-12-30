import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { payoutService } from "../../../src/services/payouts/payout.ts";
import { as, boss, dashboard, quiet, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("disputes and card payments", () => {
  const { pool, payments, disputes, told, now, paidTransfer, statusOf } = dashboard("dashboard_disputes_test");

  const notice = () => request(now.api).post("/webhooks/stripe").set("Stripe-Signature", "good").set("content-type", "application/json").send(JSON.stringify({ type: "charge.dispute.created", disputeId: "dp_1" }));
  const disputed = async () => { const id = await paidTransfer(); await pool.query("update transfers set stripe_payment_intent_id = 'pi_bad' where id = $1", [id]); return id; };
  const isBlocked = async () => (await pool.query("select 1 from blocked_users where user_id = 'u1'")).rowCount === 1;

  test("a dispute tells the admins once, blocks the customer and holds the money", async () => {
    const id = await disputed();
    await notice().expect(200);
    await notice().expect(200);
    await disputes.sync();
    expect(told).toHaveLength(1);
    expect(told[0]).toMatch(/DISPUTE.*\$52\.00[\s\S]*no longer send[\s\S]*2027-01-08/);
    expect(await isBlocked()).toBe(true);
    expect((await request(now.api).get("/admin/api/summary").set(boss)).body.disputes).toBe(1);
    expect((await request(now.api).get("/admin/api/payments/disputes").set(boss)).body[0]).toMatchObject({ id: "dp_1", transfer_id: id, sender: "Awa Jallow", blocked: true });
    expect((await request(now.api).post(`/admin/api/transfers/${id}/send`).set(boss)).body.error).toMatch(/disputed/);
    await request(now.api).post(`/admin/api/transfers/${id}/refund`).set(boss).send({ reason: "asked" }).expect(400);
    await pool.query("update transfers set updated_at = now() - interval '5 minutes'");
    await payoutService(pool, payments, now.payout, quiet).retryStuck();
    expect(now.payout.send).not.toHaveBeenCalled();
    await request(now.api).post("/admin/api/customers/u1/unblock").set(boss).expect(200);
    now.bank = { status: "won" };
    await notice().expect(200);
    expect(await isBlocked()).toBe(false);
    expect(told.slice(1)).toEqual([expect.stringMatching(/may send again/), expect.stringMatching(/won/)]);
    await request(now.api).post(`/admin/api/transfers/${id}/send`).set(boss).expect(200);
    expect(now.payout.send).toHaveBeenCalledTimes(1);
  });

  test("a lost dispute closes a transfer that never went out", async () => {
    const id = await disputed();
    await notice().expect(200);
    now.bank = { status: "lost" };
    await notice().expect(200);
    expect((await statusOf(id)).status).toBe("REFUNDED");
    expect(now.payout.send).not.toHaveBeenCalled();
  });

  test("blocking on a dispute can be switched off", async () => {
    await disputed();
    await pool.query("update pricing_settings set block_on_dispute = false");
    await notice().expect(200);
    expect([told.length, await isBlocked()]).toEqual([1, false]);
  });

  test("the payments page is for admins only and names the customer behind each payment", async () => {
    await disputed();
    for (const path of ["", "/balance", "/disputes"]) await request(now.api).get(`/admin/api/payments${path}`).set(as("u1")).expect(403);
    const { body } = await request(now.api).get("/admin/api/payments?filter=failed&after=ch_0").set(boss).expect(200);
    expect(payments.list).toHaveBeenLastCalledWith("failed", "ch_0");
    expect(body.payments.map((p: any) => p.transfer?.sender ?? null)).toEqual(["Awa Jallow", null]);
    await request(now.api).get("/admin/api/payments?filter=constructor").set(boss).expect(200);
    expect(payments.list).toHaveBeenLastCalledWith("", undefined);
    vi.mocked(payments.balance).mockRejectedValueOnce(new Error("Invalid API Key provided: abc"));
    expect((await request(now.api).get("/admin/api/payments/balance").set(boss)).body.error).toMatch(/could not be asked/);
  });
});
