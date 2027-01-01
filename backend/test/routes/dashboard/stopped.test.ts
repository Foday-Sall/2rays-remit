import request from "supertest";
import { describe, expect, test } from "vitest";
import { payoutService } from "../../../src/services/payouts/payout.ts";
import { findTransfer } from "../../../src/repositories/transfers.ts";
import { boss, dashboard, quiet, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("a person who was shut out", () => {
  const { pool, payments, now, paidTransfer, statusOf, sendIds, approveId, send } = dashboard("dashboard_stopped_test");

  const post = (path: string, body: object = {}) => request(now.api).post(`/admin/api/${path}`).set(boss).send(body);
  const tryToSend = async (id: string) => payoutService(pool, payments, now.payout, quiet).send((await findTransfer(pool, id))!);
  test("a ban also holds money that was not sent yet, and lifting it lets it go", async () => {
    const id = await paidTransfer();
    await post("signins/people/u1/ban", { reason: "Stolen card" }).expect(200);
    await tryToSend(id);
    expect(now.payout.send).not.toHaveBeenCalled();
    await post("signins/people/u1/unban").expect(200);
    await tryToSend(id);
    expect((await statusOf(id)).status).toBe("DELIVERED");
  });

  test("a banned person cannot send from a new account in the same name", async () => {
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ('u9', 'awa', 'JALLOW', '1990-02-03') on conflict do nothing");
    await post("signins/people/u1/ban", { reason: "Stolen card" }).expect(200);
    expect((await send("u9")).body.code).toBe("BLOCKED");
    await post("signins/people/u1/unban").expect(200);
    expect((await send("u9")).body.code).toBe("KYC_REQUIRED");
  });

  test("lifting a ban does not lift a stop the admin set apart from it", async () => {
    await post("customers/u1/block").expect(200);
    await post("signins/people/u1/ban", { reason: "Stolen card" }).expect(200);
    await post("signins/people/u1/unban").expect(200);
    expect((await pool.query("select blocked_by from blocked_users where user_id = 'u1'")).rows).toEqual([{ blocked_by: "boss@example.com" }]);
  });

  test("taking back an ID holds money that was not sent yet", async () => {
    await sendIds("u1").expect(201);
    await approveId("u1");
    const id = await paidTransfer();
    await post("kyc/u1/reject", { reason: "The ID is not real" }).expect(200);
    await tryToSend(id);
    expect(now.payout.send).not.toHaveBeenCalled();
    expect((await statusOf(id)).status).toBe("PAID");
  });

  test("an admin approves only the photos they looked at", async () => {
    await sendIds("u1").expect(201);
    const seen = (await request(now.api).get("/admin/api/kyc").set(boss)).body[0].submitted_at;
    await post("kyc/u1/reject", { reason: "Too blurry" }).expect(200);
    await sendIds("u1").expect(201); // new photos, which nobody has looked at
    expect((await post("kyc/u1/approve", { submittedAt: seen })).status).toBe(400);
    expect((await post("kyc/u1/approve")).status).toBe(400);
    const fresh = (await request(now.api).get("/admin/api/kyc").set(boss)).body[0].submitted_at;
    await post("kyc/u1/approve", { submittedAt: fresh }).expect(200);
  });
});
