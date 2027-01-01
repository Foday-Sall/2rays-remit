import request from "supertest";
import { beforeEach, describe, expect, test } from "vitest";
import { addSignIn } from "../../../src/repositories/signIns.ts";
import { as, boss, dashboard, url } from "../../helpers/dashboard.ts";

describe.skipIf(!url)("sign-ins in the dashboard", () => {
  const { pool, now } = dashboard("dashboard_sign_ins_test");
  const person = "/admin/api/signins/people/u1";
  const get = async (path: string) => (await request(now.api).get(path).set(boss).expect(200)).body;
  const post = (path: string, body = {}) => request(now.api).post(path).set(boss).send(body);

  beforeEach(async () => {
    await pool.query(`delete from sign_ins; delete from "session"; update "user" set banned = null; delete from "account"; insert into "account" values ('u1', 'google', 'google-token')`);
    await pool.query(`insert into "session" (id, token, "userId", "expiresAt", "userAgent") values ('s1', 'secret-token', 'u1', now() + interval '1 day', 'okhttp/4'), ('s2', 't2', 'u1', now() + interval '1 day', 'Chrome'), ('old', 't3', 'u1', now() - interval '1 day', 'Chrome')`);
    await addSignIn(pool, { userId: "u1", method: "google", ip: "10.0.0.1", userAgent: "okhttp/4" });
  });

  test("they show who joined, the last sign-in and the open sessions, never a token", async () => {
    const list = await get("/admin/api/signins");
    expect(list).toHaveLength(2);
    expect(list.find((p: { id: string }) => p.id === "u1")).toMatchObject({ name: "Awa Jallow", open: 2, method: "google", banned: false, providers: ["google"] });
    expect(await get(`/admin/api/signins?after=${list[1].id}`)).toEqual([]);
    expect(await get(`/admin/api/signins?after=${list[0].id}`)).toHaveLength(1);
    expect(await get("/admin/api/signins/latest")).toMatchObject([{ user_id: "u1", method: "google", ip: "10.0.0.1" }]);
    const one = await get(person);
    expect(one.sessions.map((s: { id: string }) => s.id).sort()).toEqual(["s1", "s2"]);
    expect(one.history).toHaveLength(1);
    expect(JSON.stringify(one)).not.toMatch(/secret-token|google-token/);
  });

  test("refused sign-ins have their own list and do not count as the last one", async () => {
    await addSignIn(pool, { userId: "u1", method: "pin", refused: "pin" });
    expect(await get("/admin/api/signins/latest?refused=1")).toMatchObject([{ user_id: "u1", refused: "pin" }]);
    expect(await get("/admin/api/signins/latest")).toHaveLength(1);
    expect((await get("/admin/api/signins/counts")).refused).toBe(1);
    expect((await get("/admin/api/signins")).find((p: { id: string }) => p.id === "u1").method).toBe("google");
    expect((await get(person)).history.map((h: { refused: string | null }) => h.refused)).toEqual(["pin", null]);
  });

  test("every open session is listed with its person, and ended ones are not", async () => {
    const all = await get("/admin/api/signins/sessions");
    expect(all.map((s: { id: string }) => s.id)).toEqual(["s2", "s1"]);
    expect(all[0]).toMatchObject({ user_id: "u1", name: "Awa Jallow", user_agent: "Chrome" });
    expect(JSON.stringify(all)).not.toContain("secret-token");
    expect((await get("/admin/api/signins/sessions?after=s2")).map((s: { id: string }) => s.id)).toEqual(["s1"]);
    expect(await get("/admin/api/signins/use")).toMatchObject({ providers: [{ id: "google", people: 1 }], agents: [{ sessions: 1 }, { sessions: 1 }] });
  });

  test("one device or all of them can be signed out", async () => {
    expect((await post(`${person}/sign-out`, { sessionId: "s1" })).body.ended).toBe(1);
    expect((await get(person)).sessions.map((s: { id: string }) => s.id)).toEqual(["s2"]);
    await post("/admin/api/signins/people/boss/sign-out", { sessionId: "s2" }).expect(200);
    expect((await get(person)).sessions).toHaveLength(1);
    await post(`${person}/sign-out`).expect(200);
    expect((await get(person)).sessions).toHaveLength(0);
  });

  test("a ban needs a reason, ends every session and is written down", async () => {
    await post(`${person}/ban`).expect(400);
    await post(`${person}/ban`, { reason: "Stolen card" }).expect(200);
    expect(await get(person)).toMatchObject({ banned: true, ban_reason: "Stolen card", sessions: [] });
    expect(await get("/admin/api/signins/counts")).toMatchObject({ people: 2, sessions: 0, banned: 1 });
    await post(`${person}/unban`).expect(200);
    expect((await get(person)).banned).toBe(false);
    expect((await pool.query("select action from admin_audit order by id")).rows.map((r) => r.action)).toEqual(["ban", "unban"]);
  });

  test("an admin cannot be banned, and a customer cannot see or change any of it", async () => {
    await post("/admin/api/signins/people/boss/ban", { reason: "by mistake" }).expect(400);
    await post("/admin/api/signins/people/nobody/ban", { reason: "not there" }).expect(404);
    for (const path of ["/admin/api/signins", "/admin/api/signins/latest", "/admin/api/signins/counts", "/admin/api/signins/sessions", "/admin/api/signins/use", person]) await request(now.api).get(path).set(as("u1")).expect(403);
    for (const act of ["ban", "unban", "sign-out"]) await request(now.api).post(`${person}/${act}`).set(as("u1")).send({ reason: "no reason" }).expect(403);
  });
});
