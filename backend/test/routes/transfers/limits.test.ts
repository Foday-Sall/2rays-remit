import request from "supertest";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { customers, url, wallet } from "../../helpers/customers.ts";

describe.skipIf(!url)("sending limits", () => {
  const { pool, payments, now, create, pay, statusOf, startPaying } = customers("transfers_limits_test");

  const limits = (set: string) => pool.query(`update pricing_settings set ${set}`);
  const mine = async (user = "u1") => (await request(now.api).get("/transfers/limits").set("x-user", user)).body;

  beforeEach(() => limits("max_usd = 100, daily_usd = 120, monthly_usd = 200"));
  afterEach(async () => { await limits("max_usd = 1000, daily_usd = 1000, monthly_usd = 3000"); await pool.query("delete from customer_limits"); });

  test("each send, 24 hours and 30 days are counted for each person alone", async () => {
    expect(await mine()).toEqual({ maxUsd: 100, dailyUsd: 120, monthlyUsd: 200, leftUsd: 100 });
    expect((await create("u1", { ...wallet, sendUsd: 101 })).body.error).toBe("Amount must be between $5 and $100");
    const { body } = await create("u1", { ...wallet, sendUsd: 100 });
    await pay(body.id);
    expect((await mine()).leftUsd).toBe(20);
    expect((await create()).body.error).toBe("You can send $20 more for now. Your limit is $120 in 24 hours.");
    expect((await create("u2")).status).toBe(201);
    await pool.query("update transfers set created_at = now() - interval '25 hours', paid_at = now() - interval '25 hours' where id = $1", [body.id]);
    const second = await create("u1", { ...wallet, sendUsd: 100 });
    await pay(second.body.id);
    expect((await create()).body.error).toBe("You reached your limit of $200 in 30 days. Try again later.");
    await pool.query("update transfers set created_at = now() - interval '31 days', paid_at = now() - interval '31 days'");
    expect((await create()).status).toBe(201);
  });

  test("a refunded transfer does not use up the limit", async () => {
    await pay((await create("u1", { ...wallet, sendUsd: 100 })).body.id);
    await pool.query("update transfers set status = 'REFUNDED'");
    expect((await mine()).leftUsd).toBe(100);
  });

  test("one person can have a higher or lower limit than everyone", async () => {
    await pool.query("insert into customer_limits (user_id, max_usd, daily_usd, updated_by) values ('u1', 200, 200, 'boss'), ('u2', 20, null, 'boss')");
    expect(await mine()).toEqual({ maxUsd: 200, dailyUsd: 200, monthlyUsd: 200, leftUsd: 200 });
    expect((await create("u1", { ...wallet, sendUsd: 200 })).status).toBe(201);
    expect((await create("u2")).body.error).toBe("Amount must be between $5 and $20");
  });

  test("several payments opened together cannot get past the limit", async () => {
    const ids = [];
    for (let i = 0; i < 4; i++) ids.push((await create("u1", { ...wallet, sendUsd: 100 })).body.id);
    vi.mocked(payments.closeUnpaid).mockResolvedValue("processing"); // the earlier one is being paid at this moment
    const answers = await Promise.all(ids.map((id) => startPaying(id)));
    vi.mocked(payments.closeUnpaid).mockResolvedValue("canceled");
    expect(answers.filter((r) => r.status === 200)).toHaveLength(1);
    expect(answers.find((r) => r.status !== 200)!.body.error).toMatch(/still being finished/);
  });

  test("a payment the person walked away from is closed and does not use the limit", async () => {
    const [first, second] = [(await create("u1", { ...wallet, sendUsd: 100 })).body.id, (await create("u1", { ...wallet, sendUsd: 100 })).body.id];
    await startPaying(first).expect(200);
    await startPaying(first).expect(200); // a second card for the same transfer
    await startPaying(second).expect(200);
    expect([await statusOf(first), await statusOf(second)]).toEqual(["EXPIRED", "CREATED"]);
  });

  test("a limit lowered after the transfer was made still holds at payment", async () => {
    const { id } = (await create("u1", { ...wallet, sendUsd: 100 })).body;
    await limits("max_usd = 60");
    expect((await startPaying(id)).body.error).toBe("The most you can send at once is $60.");
  });
});
