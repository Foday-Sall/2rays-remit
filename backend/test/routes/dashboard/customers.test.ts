import request from "supertest";
import { describe, expect, test } from "vitest";
import { as, boss, dashboard, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("customers in the dashboard", () => {
  const { pool, now, paidTransfer, sendIds, send, setLimits } = dashboard("dashboard_customers_test");

  test("a blocked account cannot send", async () => {
    await sendIds("u1");
    await request(now.api).post("/admin/api/kyc/u1/approve").set(boss).expect(200);
    await request(now.api).post("/admin/api/customers/u1/block").set(boss).expect(200);
    expect((await send("u1")).body.code).toBe("BLOCKED");
    await request(now.api).post("/admin/api/customers/u1/unblock").set(boss).expect(200);
    await send("u1").expect(201);
  });

  test("one customer's page has their months, limits and history, and says why they were stopped", async () => {
    await paidTransfer();
    await setLimits("u1", { maxUsd: 200 }).expect(200);
    await request(now.api).post("/admin/api/customers/u1/block").set(boss).send({ reason: "Card owner called us" }).expect(200);
    const { body } = await request(now.api).get("/admin/api/customers/u1?offset=0").set(boss).expect(200);
    expect(body).toMatchObject({ name: "Awa Jallow", transfers: 1, cents: 5000, blocked: true, blocked_reason: "Card owner called us", limits: { maxCents: 20000, dayCents: 5000, monthCents: 5000 } });
    expect(body.months).toHaveLength(12);
    expect(body.months[11].cents).toBe(5000);
    expect(body.recipients).toMatchObject([{ channel: "wave", number: "+220877001234", cents: 5000 }]);
    expect(body.history.changes.map((c: { action: string }) => c.action)).toEqual(["block", "limits"]);
    await request(now.api).get("/admin/api/customers/nobody").set(boss).expect(404);
    await request(now.api).get("/admin/api/customers/u1").set(as("u1")).expect(403);
    const only = async (which: string) => (await request(now.api).get(`/admin/api/customers?only=${which}`).set(boss)).body.map((c: { id: string }) => c.id);
    expect([await only("stopped"), await only("limits"), await only("ids"), await only("toString")]).toEqual([["u1"], ["u1"], [], ["u1", "boss"]]);
  });

  test("customers show their own totals, without unpaid or refunded money", async () => {
    await paidTransfer();
    await paidTransfer();
    await pool.query("update transfers set status = 'REFUNDED' where id = $1", [await paidTransfer()]);
    await pool.query("update transfers set status = 'CREATED' where id = $1", [await paidTransfer()]);
    const { body } = await request(now.api).get("/admin/api/customers").set(boss).expect(200);
    expect(body.map((c: any) => [c.email, c.name, Number(c.transfers), Number(c.paid_cents)])).toEqual([["awa@example.com", "Awa Jallow", 3, 10400], ["boss@example.com", null, 0, 0]]);
  });

  test("an admin gives one customer their own limits, and takes them away again", async () => {
    await setLimits("u1", { maxUsd: "200", dailyUsd: "", monthlyUsd: 500 }).expect(200);
    const awa = async () => (await request(now.api).get("/admin/api/customers?q=awa").set(boss)).body[0];
    expect([Number((await awa()).max_usd), (await awa()).daily_usd, Number((await awa()).monthly_usd)]).toEqual([200, null, 500]);
    expect((await request(now.api).get("/transfers/limits").set(as("u1"))).body.maxUsd).toBe(200);
    expect((await request(now.api).get("/admin/api/audit").set(boss)).body[0]).toMatchObject({ action: "limits", target: "u1", name: "Awa Jallow" });
    await setLimits("u1", { maxUsd: 1 }).expect(400);
    await setLimits("u1", { dailyUsd: 300, monthlyUsd: 200 }).expect(400);
    await setLimits("nobody", { maxUsd: 200 }).expect(404);
    await setLimits("u1", {}).expect(200);
    expect((await awa()).max_usd).toBeNull();
    await request(now.api).put("/admin/api/customers/u1/limits").set(as("u1")).send({ maxUsd: 9000 }).expect(403);
  });

  test("someone who does not exist cannot be stopped", async () => {
    await request(now.api).post("/admin/api/customers/nobody/block").set(boss).expect(404);
    expect((await pool.query("select 1 from blocked_users")).rowCount).toBe(0);
  });
});
