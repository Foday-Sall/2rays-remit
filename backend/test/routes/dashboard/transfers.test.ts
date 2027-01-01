import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { PayoutError } from "../../../src/clients/waychit.ts";
import { as, boss, dashboard, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("transfers in the dashboard", () => {
  const { pool, refunds, now, paidTransfer, statusOf, sendIds } = dashboard("dashboard_transfers_test");

  test("marking a transfer as sent by hand needs a receipt, and one receipt closes one transfer", async () => {
    const [a, b] = [await paidTransfer(), await paidTransfer()];
    await request(now.api).post(`/admin/api/transfers/${a}/sent-by-hand`).set(boss).send({}).expect(400);
    await request(now.api).post(`/admin/api/transfers/${a}/sent-by-hand`).set(boss).send({ reference: "WAVE-123" }).expect(200);
    expect(await statusOf(a)).toEqual({ status: "DELIVERED", payout_id: "manual:WAVE-123" });
    await request(now.api).post(`/admin/api/transfers/${b}/sent-by-hand`).set(boss).send({ reference: "WAVE-123" }).expect(400);
    await request(now.api).post(`/admin/api/transfers/${a}/refund`).set(boss).send({ reason: "twice" }).expect(400);
    expect(refunds).toEqual([]);
  });

  test("nothing is paid or refunded by hand when Waychit already has the payout", async () => {
    const id = await paidTransfer();
    now.payout.findByTransfer = vi.fn(async () => ({ id: "po_old", status: "pending" }));
    await request(now.api).post(`/admin/api/transfers/${id}/refund`).set(boss).send({ reason: "stuck" }).expect(400);
    expect(refunds).toEqual([]);
    expect((await statusOf(id)).status).toBe("PAYOUT_PENDING");
  });

  test("with no working Waychit key an admin can still refund", async () => {
    const id = await paidTransfer();
    now.payout.findByTransfer = vi.fn(async () => { throw new PayoutError(401, "bad key"); });
    await request(now.api).post(`/admin/api/transfers/${id}/refund`).set(boss).send({ reason: "cannot deliver" }).expect(200);
    expect(refunds).toEqual([id]);
    expect((await statusOf(id)).status).toBe("REFUNDED");
  });

  test("Send now on a test payment sends nothing", async () => {
    const id = await paidTransfer(false);
    expect((await request(now.api).post(`/admin/api/transfers/${id}/send`).set(boss).expect(200)).body.status).toBe("PAID");
    expect(now.payout.send).not.toHaveBeenCalled();
  });

  test("the graphs count only money that was sent, on the admin's own days", async () => {
    await paidTransfer();
    await pool.query("update transfers set status = 'REFUNDED' where id = $1", [await paidTransfer()]);
    const { body } = await request(now.api).get("/admin/api/overview?offset=300").set(boss).expect(200);
    expect(body.days).toHaveLength(30);
    expect(body.days[29]).toMatchObject({ day: new Date(Date.now() - 300 * 60000).toISOString().slice(0, 10), transfers: 1, cents: 5000 });
    expect(body.wallets).toEqual([{ channel: "wave", cents: 5000 }]);
    expect(body.latest).toHaveLength(2);
    expect(body.statuses.map((s: { status: string; transfers: number }) => `${s.status} ${s.transfers}`).sort()).toEqual(["PAID 1", "REFUNDED 1"]);
    await request(now.api).get("/admin/api/overview?offset=nonsense").set(boss).expect(200);
    await request(now.api).get("/admin/api/overview").set(as("u1")).expect(403);
  });

  test("the next page starts after the last row, also when two rows share a time", async () => {
    await pool.query("insert into transfers (id, user_id, status, send_cents, fee_cents, total_cents, receive_gmd, rate, channel, created_at) select gen_random_uuid(), 'u1', 'DELIVERED', 5000, 200, 5200, 3600, 72, 'wave', now() - (n / 40) * interval '1 day' from generate_series(1, 60) n");
    const page = async (after = "") => (await request(now.api).get(`/admin/api/transfers?after=${after}`).set(boss)).body.map((t: { id: string }) => t.id);
    const first = await page(), second = await page(first.at(-1));
    expect([first.length, second.length, new Set([...first, ...second]).size]).toEqual([50, 10, 60]);
    expect((await page("nonsense")).length).toBe(50);

    await pool.query("insert into admin_audit (admin_email, action) select 'boss@example.com', 'rates' from generate_series(1, 55)");
    const log = async (after = "") => (await request(now.api).get(`/admin/api/audit?after=${after}`).set(boss)).body.map((r: { id: string }) => r.id);
    const newest = await log();
    expect([newest.length, (await log(newest.at(-1))).length]).toEqual([50, 5]);
    const people = async (after: string) => (await request(now.api).get(`/admin/api/customers?after=${after}`).set(boss)).body.map((c: { id: string }) => c.id);
    expect(await people("u1")).toContain("boss");
    expect(await people("u1")).not.toContain("u1");
    await sendIds("u1");
    expect((await request(now.api).get("/admin/api/kyc?after=u1").set(boss)).body).toEqual([]);
  });

  test("transfers are found by receipt, phone, recipient and customer", async () => {
    const id = await paidTransfer();
    await pool.query("update transfers set recipient_name = 'Fatou Camara' where id = $1", [id]);
    await paidTransfer();
    const found = async (q: string) => (await request(now.api).get("/admin/api/transfers").query({ q }).set(boss).expect(200)).body.map((t: { id: string }) => t.id);
    const receipt = `2R-${id.slice(0, 8).toUpperCase()}`;
    expect([await found(receipt), await found(receipt.slice(0, 9)), await found(id), await found("camara")]).toEqual([[id], [id], [id], [id]]);
    expect([(await found("877001234")).length, (await found("awa jal")).length, (await found("awa@example")).length, (await found("")).length]).toEqual([2, 2, 2, 2]);
    expect([await found("nobody"), await found("2R-"), await found("%")]).toEqual([[], [], []]);
    await request(now.api).get("/admin/api/transfers?q=%00").set(boss).expect(400);
  });
});
