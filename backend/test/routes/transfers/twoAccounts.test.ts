import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { customers, url, wallet } from "../../helpers/customers.ts";
import { givePin } from "../../helpers/givePin.ts";

describe.skipIf(!url)("one person with two accounts", () => {
  const { pool, payments, create, statusOf, startPaying } = customers("two_accounts_test");

  // u3 has the same legal name and birth date as u1.
  beforeAll(async () => {
    await pool.query("insert into user_profiles (user_id, first_name, last_name, birth_date) values ('u3', 'AWA', 'jallow', '1990-02-03')");
    await givePin(pool, "u3");
  });
  beforeEach(() => pool.query("update pricing_settings set max_usd = 100, daily_usd = 120, monthly_usd = 200"));
  afterAll(() => { vi.mocked(payments.closeUnpaid).mockResolvedValue("canceled"); });

  const big = { ...wallet, sendUsd: 100 };

  test("payments opened from both accounts cannot pass the limit together", async () => {
    vi.mocked(payments.closeUnpaid).mockResolvedValue("processing");
    const [a, b] = [(await create("u1", big)).body.id, (await create("u3", big)).body.id];
    const answers = await Promise.all([startPaying(a, "u1"), startPaying(b, "u3")]);
    expect(answers.map((r) => r.status).sort()).toEqual([200, 400]);
  });

  test("a payment left open on the other account is closed first", async () => {
    vi.mocked(payments.closeUnpaid).mockResolvedValue("canceled");
    const [a, b] = [(await create("u1", big)).body.id, (await create("u3", big)).body.id];
    await startPaying(a, "u1").expect(200);
    await startPaying(b, "u3").expect(200);
    expect([await statusOf(a), await statusOf(b)]).toEqual(["EXPIRED", "CREATED"]);
    expect((await pool.query("select card_tries from transfers where id = $1", [b])).rows[0].card_tries).toBe(1);
  });
});
