import request from "supertest";
import { describe, expect, test } from "vitest";
import { as, boss, dashboard, jpeg, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("ID checks", () => {
  const { pool, mails, now, sendIds, send } = dashboard("dashboard_kyc_test");

  test("a first send waits for an approved ID", async () => {
    expect((await send("u1")).body.code).toBe("KYC_REQUIRED");
    await sendIds("u1").expect(201);
    expect((await send("u1")).body.code).toBe("KYC_REQUIRED");
    await request(now.api).post("/admin/api/kyc/u1/approve").set(boss).expect(200);
    await send("u1").expect(201);
    expect(mails).toContain("u1: Your identity is verified");
  });

  test("photos are stored encrypted, shown only to an admin, and every look is recorded", async () => {
    await sendIds("u1").expect(201);
    const { rows } = await pool.query("select id_image from kyc_submissions");
    expect(rows[0].id_image.includes(Buffer.from(jpeg, "base64"))).toBe(false);
    await request(now.api).get("/admin/api/kyc/u1/id").set(as("u1")).expect(403);
    await request(now.api).get("/admin/api/kyc/u1/id").expect(401);
    const photo = await request(now.api).get("/admin/api/kyc/u1/id").set(boss).expect(200);
    expect(photo.headers["content-type"]).toContain("image/jpeg");
    expect(Buffer.from(photo.body).toString("base64")).toBe(jpeg);
    expect((await request(now.api).get("/admin/api/audit").set(boss)).body[0].action).toBe("view-id");
  });

  test("only a photo is taken, an approved ID cannot be replaced, a rejected one can", async () => {
    expect((await sendIds("u1", Buffer.from("<script>").toString("base64"))).status).toBe(400);
    await sendIds("u1").expect(201);
    expect((await sendIds("u1")).status).toBe(400);
    await request(now.api).post("/admin/api/kyc/u1/reject").set(boss).send({}).expect(400);
    await request(now.api).post("/admin/api/kyc/u1/reject").set(boss).send({ reason: "Too blurry" }).expect(200);
    expect((await request(now.api).get("/kyc").set(as("u1"))).body).toEqual({ status: "rejected", reason: "Too blurry" });
    await sendIds("u1").expect(201);
  });
});
