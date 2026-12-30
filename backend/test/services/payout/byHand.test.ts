import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, test } from "vitest";
import { notFound, payouts, url } from "../../helpers/payouts.ts";

describe.skipIf(!url)("payouts an admin made by hand", () => {
  const { pool, said, service, now } = payouts("payout_byHand_test");

  const byHand = async (status: string, payoutId: string | null, age = "20 minutes") => {
    const id = randomUUID();
    await pool.query(
      `insert into admin_payouts (id, channel, phone_number, amount_gmd, status, payout_id, created_by, created_at, updated_at)
       values ($1, 'wave', '+220877001234', 500, $2, $3, 'boss', now() - $4::interval, now() - interval '5 minutes')`, [id, status, payoutId, age]);
    return async () => (await pool.query("select status, payout_id, error from admin_payouts where id = $1", [id])).rows[0];
  };
  beforeEach(() => pool.query("delete from admin_payouts"));

  test("one that timed out is followed to its end and told once", async () => {
    const look = await byHand("unknown", null);
    now.answer = () => [200, { data: { id: "po_7", status: "succeeded" } }];
    await service.retryStuck();
    await service.checkPayout("po_7");
    expect(await look()).toMatchObject({ status: "succeeded", payout_id: "po_7" });
    expect(said).toEqual(["A payout made by hand arrived\nD 500 to wave ...234"]);
  });

  test("one Waychit never got is closed only after ten minutes, so it cannot be paid twice", async () => {
    const [fresh, old] = [await byHand("sending", null, "3 minutes"), await byHand("sending", null)];
    now.answer = () => notFound;
    await service.retryStuck();
    expect([(await fresh()).status, (await old()).status]).toEqual(["sending", "failed"]);
  });

  test("while Waychit cannot be asked nothing is concluded", async () => {
    const look = await byHand("unknown", null);
    now.answer = () => [503, "down"];
    await service.retryStuck();
    expect((await look()).status).toBe("unknown");
  });
});
