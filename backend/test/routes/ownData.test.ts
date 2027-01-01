import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, test } from "vitest";
import { customers, url } from "../helpers/customers.ts";
import { givePin } from "../helpers/givePin.ts";

const phone = { u1: "phone-of-user-one-1", u2: "phone-of-user-two-2" };
type User = keyof typeof phone;

describe.skipIf(!url)("each customer reaches only their own data", () => {
  const { pool, now, create, pay } = customers("own_data_test");
  const ask = (user: User, method: "get" | "post" | "put" | "delete", path: string) =>
    request(now.api)[method](path).set("x-user", user).set("x-device-id", phone[user]).set("x-device-name", `Phone of ${user}`);
  let transfer: string;

  beforeEach(async () => {
    await pool.query("delete from user_devices; delete from device_locks");
    await givePin(pool, "u1");
    transfer = (await create("u1").expect(201)).body.id;
    await pay(transfer);
    await pool.query("delete from user_pins");
    await ask("u1", "get", "/devices").expect(200);
  });

  test("someone else's transfers cannot be listed, opened or paid", async () => {
    expect((await ask("u1", "get", "/transfers").expect(200)).body.map((t: { id: string }) => t.id)).toEqual([transfer]);
    expect((await ask("u2", "get", "/transfers").expect(200)).body).toEqual([]);
    const [theirs, unknown] = [await ask("u2", "get", `/transfers/${transfer}`), await ask("u2", "get", `/transfers/${randomUUID()}`)];
    expect([theirs.status, theirs.body]).toEqual([404, unknown.body]); // nothing gives away that it exists
    await ask("u2", "post", `/transfers/${transfer}/payment-intent`).send({ paymentMethodId: "pm_1" }).expect(404);
  });

  test("names, limits, PINs and devices are each person's own", async () => {
    expect((await ask("u2", "get", "/profile")).body.name).toBe("Modou Sarr");
    const left = async (user: User) => (await ask(user, "get", "/transfers/limits")).body.leftUsd;
    expect(await left("u2") - await left("u1")).toBe(50);
    await ask("u1", "put", "/pin").send({ pin: "482193" }).expect(204);
    expect((await ask("u2", "get", "/pin")).body).toEqual({ set: false, digits: null, approved: false });
    expect((await ask("u2", "post", "/pin/check").send({ pin: "482193" })).body).toEqual({ ok: false, missing: true });
    expect((await ask("u2", "get", "/devices")).body.devices.map((d: { name: string }) => d.name)).toEqual(["Phone of u2"]);
  });

  test("an id sent by the app never decides whose data it is", async () => {
    expect((await ask("u2", "post", "/pin/longer").send({ old: "4821", pin: "739164", userId: "u1" })).body).toEqual({ ok: false, missing: true, digits: null });
    await ask("u2", "put", "/pin").send({ pin: "111122", userId: "u1", user_id: "u1" }).expect(204);
    expect((await ask("u1", "get", "/pin")).body).toEqual({ set: false, digits: null, approved: false });
    expect((await ask("u2", "get", "/transfers?userId=u1&user_id=u1")).body).toEqual([]);
    const { body } = await create("u2", { sendUsd: 50, channel: "wave", phoneNumber: "+220877001234", userId: "u1", user_id: "u1" }).expect(201);
    expect((await pool.query("select user_id from transfers where id = $1", [body.id])).rows[0].user_id).toBe("u2");
  });

  test("another person's device cannot be approved", async () => {
    await ask("u2", "get", "/devices");
    await ask("u2", "put", "/devices/lock").send({ locked: true }).expect(200);
    const { rows } = await pool.query("select ref from user_devices where user_id = 'u1'");
    await ask("u2", "post", `/devices/${rows[0].ref}/approve`).expect(404);
  });

  test("without a sign-in nothing opens, and a customer opens no admin page", async () => {
    for (const path of ["/transfers", "/transfers/limits", `/transfers/${transfer}`, "/profile", "/pin", "/devices", "/kyc"]) await request(now.api).get(path).expect(401);
    await request(now.api).delete("/account").expect(401);
    const pages = ["me", "summary", "overview", "transfers", "kyc", "kyc/u1/id", "customers", "customers/u1", "payments", "payments/balance", "payments/disputes", "payouts", "pricing", "audit"];
    for (const page of pages) expect([page, (await ask("u2", "get", `/admin/api/${page}`)).status]).toEqual([page, 403]);
    const changes = [`transfers/${transfer}/send`, `transfers/${transfer}/refund`, `transfers/${transfer}/sent-by-hand`, "kyc/u2/approve", "customers/u2/unblock", "payouts"];
    for (const change of changes) expect([change, (await ask("u2", "post", `/admin/api/${change}`)).status]).toEqual([change, 403]);
    for (const change of ["pricing", "customers/u2/limits"]) expect([change, (await ask("u2", "put", `/admin/api/${change}`)).status]).toEqual([change, 403]);
  });
});
