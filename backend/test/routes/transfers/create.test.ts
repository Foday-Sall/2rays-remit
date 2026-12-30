import request from "supertest";
import { describe, expect, test } from "vitest";
import { customers, url, wallet } from "../../helpers/customers.ts";

describe.skipIf(!url)("making a transfer", () => {
  const { pool, now, create } = customers("transfers_create_test");

  test("legal details are saved once and only for adults", async () => {
    const put = (birthDate: string) => request(now.api).put("/profile").set("x-user", "p1").set("x-phone", "no").send({ firstName: "Awa", lastName: "Jallow", birthDate });
    expect((await put("2020-01-01")).body.error).toBe("You must be 18 or older to send money.");
    expect((await put("1990-02-30")).status).toBe(400);
    expect((await put("1990-02-03")).status).toBe(204);
    expect((await request(now.api).get("/profile").set("x-user", "p1")).body.name).toBe("Awa Jallow");
    expect((await request(now.api).get("/profile")).status).toBe(401);
  });

  test("pricing and quote are public", async () => {
    expect((await request(now.api).get("/pricing")).body.rate).toBe(72);
    expect((await request(now.api).get("/quote?sendUsd=50")).body.totalCents).toBe(5315);
  });

  test("bad shapes get a plain sentence, not a crash", async () => {
    expect((await create("u1", { ...wallet, sendUsd: "abc" })).body.error).toBe("Enter an amount to send.");
    expect((await create("u1", { ...wallet, channel: undefined })).body.error).toBe("Choose a wallet or bank.");
    expect((await create("u1", { ...wallet, channel: "crypto" })).body.error).toBe("Choose a wallet or bank.");
    const { id } = (await create()).body;
    expect((await request(now.api).post(`/transfers/${id}/payment-intent`).set("x-user", "u1").send({})).body.error).toBe("Payment method missing.");
  });

  test("the same Idempotency-Key makes one transfer, even when sent twice", async () => {
    const send = () => request(now.api).post("/transfers").set("x-user", "u1").set("Idempotency-Key", "tap-1").send(wallet);
    const [first, second] = [await send(), await send()];
    expect(first.status).toBe(201);
    expect(second.body.id).toBe(first.body.id);
    const { rows } = await pool.query("select count(*)::int as n from transfers where user_id = 'u1'");
    expect(rows[0].n).toBe(1);
  });

  test("sending is rate limited to 10 a minute per user, polling is not", async () => {
    const results = [];
    for (let i = 0; i < 11; i++) results.push((await create()).status);
    expect(results.slice(-1)[0]).toBe(429);
    expect((await create("u2")).status).toBe(201);
    expect((await request(now.api).get("/transfers/none").set("x-user", "u1")).status).toBe(404);
  });

  test("only new QCell and Africell numbers are accepted", async () => {
    const tryNumber = async (phoneNumber: string) => (await create("u1", { ...wallet, phoneNumber })).status;
    expect([await tryNumber("+220831234567"), await tryNumber("+220871234567")]).toEqual([201, 201]);
    for (const bad of ["+2207001234", "+2208712345", "+220891234567", "+220861234567", "+16465550134"]) expect(await tryNumber(bad)).toBe(400);
  });

  test("a bank transfer needs only the account number, and a named bank must be one we know", async () => {
    const bank = { sendUsd: 50, channel: "bank", accountNumber: "1234567890" };
    expect((await create("u1", bank)).status).toBe(201);
    expect((await create("u1", { ...bank, bankName: "Nowhere Bank" })).body.error).toBe("Choose a bank.");
    expect((await create("u1", { ...bank, bankName: "Orabank" })).status).toBe(201);
  });

  test("transfers need a signed-in user", async () => {
    expect((await request(now.api).post("/transfers").send({})).status).toBe(401);
  });

  test("no transfer without a legal name and date of birth", async () => {
    const res = await create("no-profile");
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/legal name/);
  });

  test("broken requests get a 4xx, not a crash", async () => {
    expect((await request(now.api).post("/webhooks/stripe")).status).toBe(400);
    expect((await request(now.api).get("/transfers/%E0").set("x-user", "u1")).status).toBe(400);
    expect((await create("u1", { ...wallet, recipientName: "x".repeat(200_000) })).status).toBe(413);
  });

  test("a name cannot carry line breaks, hidden letters or bytes the database refuses", async () => {
    const { body } = await create("u1", { ...wallet, recipientName: "Binta\n\nDelivered:\u202e 2R\u0000FAKE" }).expect(201);
    expect(body.recipientName).toBe("Binta Delivered: 2R FAKE");
    expect((await request(now.api).post("/webhooks/waychit").send({ data: { id: "po\u0000" } })).status).toBe(400);
  });

  test("an unverified phone cannot start a transfer", async () => {
    expect((await create("u1").set("x-phone", "no")).status).toBe(403);
  });

  test("the server prices the transfer and ignores amounts from the app", async () => {
    const res = await create("u1", { ...wallet, totalCents: 1, receiveGmd: 99999 });
    expect(res.body).toMatchObject({ status: "CREATED", totalCents: 5315, receiveGmd: 3600 });
  });

  test("bad recipients are refused with a plain sentence", async () => {
    const res = await create("u1", { ...wallet, phoneNumber: "+1555" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Gambian number/);
  });
});
