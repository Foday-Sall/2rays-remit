import request from "supertest";
import { describe, expect, test } from "vitest";
import { customers, url, wallet } from "../../helpers/customers.ts";

describe.skipIf(!url)("the same retry key", () => {
  const { pool, now } = customers("transfers_same_key_test");
  const send = (body: object, key = "key-1", user = "u1") => request(now.api).post("/transfers").set("x-user", user).set("Idempotency-Key", key).send(body);

  test("nine requests at once make one transfer", async () => {
    await pool.query("update pricing_settings set daily_usd = 5000, monthly_usd = 9000");
    const answers = await Promise.all(Array.from({ length: 9 }, () => send(wallet)));
    expect(new Set(answers.map((r) => r.body.id)).size).toBe(1);
    expect((await pool.query("select count(*)::int as n from transfers")).rows[0].n).toBe(1);
  });

  test("with other details it is refused, so nobody pays for a transfer they did not ask for", async () => {
    const { body } = await send(wallet).expect(201);
    for (const change of [{ sendUsd: 60 }, { phoneNumber: "+220877009999" }, { channel: "qmoney" }]) {
      expect((await send({ ...wallet, ...change })).status).toBe(409);
    }
    expect((await send({ ...wallet, sendUsd: "50.00" }).expect(200)).body.id).toBe(body.id);
  });

  test("belongs to one person", async () => {
    const mine = (await send(wallet).expect(201)).body.id;
    expect((await send(wallet, "key-1", "u2").expect(201)).body.id).not.toBe(mine);
  });
});
