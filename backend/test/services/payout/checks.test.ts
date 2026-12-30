import { describe, expect, test } from "vitest";
import { paidRight, payouts, url } from "../../helpers/payouts.ts";

describe.skipIf(!url)("what is checked and told about a payout", () => {
  const { pool, check, said, service, now, add, statusOf, runPasses } = payouts("payout_checks_test");

  test.each([true, false])("whether a payment was live is taken from Stripe (%s)", async (live) => {
    const t = await add("CREATED", null, !live);
    check.mockResolvedValue({ ...paidRight(t.id), live });
    expect((await service.confirmPaid(t.id))!.live).toBe(live);
  });

  test("every step is written to the history", async () => {
    const t = await add("CREATED");
    check.mockResolvedValue(paidRight(t.id));
    await service.confirmPaid(t.id);
    now.answer = () => [400, "Insufficient balance"];
    await service.send(t);
    now.answer = () => [201, { data: { id: "po_1", status: "succeeded" } }];
    await service.send(t);
    const { rows } = await pool.query("select source, event, detail from transfer_events where transfer_id = $1 order by id", [t.id]);
    expect(rows.map((r) => [r.source, r.event, r.detail])).toEqual([
      ["app", "CREATED", null], ["stripe", "PAID", t.id], ["waychit", "TRY_FAILED", "Try 1: Insufficient balance"], ["waychit", "DELIVERED", "po_1"],
    ]);
  });

  test("a late 'pending' answer never undoes a delivered transfer", async () => {
    const t = await add("PAYOUT_PENDING", "po_1");
    await service.apply(t, "succeeded");
    await service.apply(t, "pending");
    expect(await statusOf(t.id)).toBe("DELIVERED");
  });

  test.each([["amountCents", 100], ["currency", "gmd"], ["transferId", "someone-else"], ["status", "processing"]])("a payment with the wrong %s is not trusted", async (field, value) => {
    const t = await add("CREATED");
    check.mockResolvedValue({ ...paidRight(t.id), [field]: value });
    expect(await service.confirmPaid(t.id)).toBeNull();
    expect(await statusOf(t.id)).toBe("CREATED");
  });

  test("the owner is told once about each payment and delivery, without the full number", async () => {
    const t = await add("CREATED");
    check.mockResolvedValue(paidRight(t.id));
    now.answer = () => [201, { data: { id: "po_1", status: "succeeded" } }];
    await service.send((await service.confirmPaid(t.id))!);
    expect(await service.confirmPaid(t.id)).toBeNull();
    expect(said).toHaveLength(2);
    expect(said[0]).toMatch(/^Payment received\n\$53\.15 paid, D 3600 to wave \.\.\.234\n[^]*Stripe took \$1\.84$/);
    expect(said[1]).toMatch(/^Delivered/);
    expect(said.join()).not.toContain("877001234");
  });

  test("an empty Waychit balance is reported once, not every 2 minutes", async () => {
    now.answer = () => [400, { message: "Insufficient balance" }];
    await add("PAID");
    await runPasses(3);
    expect(said).toHaveLength(1);
    expect(said[0]).toContain("Insufficient balance");
  });

  test("a bank payout names the bank", async () => {
    let sent: any;
    now.answer = (_m, _p, body) => { sent = body; return [201, { data: { id: "po_1", status: "pending" } }]; };
    const t = await add("PAID");
    await service.send({ ...t, channel: "bank", accountNumber: "1234567890", bankName: "Orabank" });
    expect(sent).toMatchObject({ channel: "bank", destination: { accountNumber: "1234567890" }, metadata: { bank: "Orabank" } });
  });

  test("the request matches the Waychit docs", async () => {
    let sent: any;
    now.answer = (_m, path, body) => { sent = { path, body }; return [201, { data: { id: "po_1", status: "pending" } }]; };
    const t = await add("PAID");
    await service.send(t);
    expect(sent).toEqual({ path: "/v1/payouts", body: { channel: "wave", amount: 3600, destination: { phoneNumber: "+220877001234" }, clientReference: t.id, reason: "2Rays Remit transfer" } });
  });
});
