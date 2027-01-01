import request from "supertest";
import { describe, expect, test } from "vitest";
import { createApp } from "../../../src/app.ts";
import { hashPin } from "../../../src/services/security/pinHash.ts";
import { customers, url, wallet } from "../../helpers/customers.ts";

describe.skipIf(!url)("sending needs the PIN", () => {
  const { pool, payments, now } = customers("pin_to_send_test");

  test("a signed-in call cannot send until that same sign-in gave the PIN", async () => {
    const pin = await hashPin("481516");
    await pool.query("update user_pins set salt = $1, pin_hash = $2, digits = 6, ok_session = null, ok_until = null", [pin.salt, pin.hash]);
    const app = createApp({
      pool, payments, payouts: now.service, requirePhoneVerified: true,
      getUser: async (h) => ({ id: "u1", phoneVerified: true, freshSignIn: false, sessionId: String(h["x-session"]) }),
    });
    const send = (session: string) => request(app).post("/transfers").set("x-session", session).send(wallet);
    const check = (value: string) => request(app).post("/pin/check").set("x-session", "a").send({ pin: value });

    expect((await send("a")).body).toMatchObject({ code: "PIN_NEEDED" });
    await check("000000");
    expect((await send("a")).status).toBe(403);
    await check("481516");
    expect((await request(app).get("/pin").set("x-session", "a")).body.approved).toBe(true);
    expect((await send("b")).status).toBe(403);
    expect((await send("a")).status).toBe(201);
    await pool.query("update user_pins set ok_until = now() - interval '1 second'");
    expect((await send("a")).status).toBe(403);
  });
});
