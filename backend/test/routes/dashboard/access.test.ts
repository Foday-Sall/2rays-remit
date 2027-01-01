import request from "supertest";
import { describe, expect, test } from "vitest";
import { as, boss, dashboard, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("who gets in, and the settings", () => {
  const { pool, told, now, paidTransfer } = dashboard("dashboard_access_test");

  test("the dashboard shuts out everyone but a fresh, Google-proven admin", async () => {
    await request(now.api).get("/admin/api/summary").expect(401);
    await request(now.api).get("/admin/api/summary").set(as("u1")).expect(403);
    await request(now.api).get("/admin/api/summary").set(boss).set("x-unproven", "yes").expect(403);
    await request(now.api).get("/admin/api/summary").set(boss).set("x-stale", "1").expect(401);
    await request(now.api).get("/admin/api/summary").set(boss).expect(200);
  });

  test("rates are saved as typed, and a typo is refused", async () => {
    const rates = { rate: 73, feePercent: 1, stripePercent: 2.9, stripeFlat: 0.3, payoutPercent: 1.6, minUsd: 5, maxUsd: 1000, dailyUsd: 900, monthlyUsd: 2000, maxPayoutGmd: 10000, dailyPayoutGmd: 40000, blockOnDispute: false, codesPerAddress: 3, codesPerHour: 200, refundsPerDay: 3, cardTriesPerDay: 10, holdRisky: true };
    await request(now.api).put("/admin/api/pricing").set(boss).send({ ...rates, rate: 730 }).expect(400);
    await request(now.api).put("/admin/api/pricing").set(boss).send(rates).expect(200);
    expect(told[0]).toMatch(/^Settings changed by boss@example.com\nRate 72 to 73\n/);
    await request(now.api).put("/admin/api/pricing").set(boss).send(rates).expect(200);
    expect(told).toHaveLength(1);
    await request(now.api).put("/admin/api/pricing").set(boss).send({ ...rates, dailyUsd: 3000 }).expect(400);
    expect((await request(now.api).get("/admin/api/pricing").set(boss)).body).toMatchObject({ dailyUsd: 900, monthlyUsd: 2000, maxPayoutGmd: 10000, dailyPayoutGmd: 40000, blockOnDispute: false });
    const { body } = await request(now.api).get("/pricing").expect(200);
    expect(Object.keys(body).sort()).toEqual(["feeFlatUsd", "feePct", "maxUsd", "minUsd", "rate", "updatedAt"]);
    expect([body.rate, body.feePct]).toEqual([73, (1 + 0.016 + 0.01) / (1 - 0.029) - 1]);
    expect(body.blockOnDispute).toBeUndefined(); // our own rules are not public
  });

  test("the database refuses a wrong status or amount", async () => {
    const id = await paidTransfer();
    await expect(pool.query("update transfers set status = 'DELIVERD' where id = $1", [id])).rejects.toThrow("transfers_status");
    await expect(pool.query("update transfers set send_cents = -1 where id = $1", [id])).rejects.toThrow("transfers_amounts");
  });
});
