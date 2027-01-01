import { getMigrations } from "better-auth/db/migration";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import { createAuth } from "../../src/auth/createAuth.ts";
import { makeGetUser } from "../../src/auth/getUser.ts";
import { methodOf } from "../../src/auth/signInHistory.ts";
import { migrate } from "../../src/db/migrate.ts";
import { ban, unban } from "../../src/repositories/signIns.ts";

const url = process.env.TEST_DATABASE_URL;

test("how someone signed in is read from the call", () => {
  expect(methodOf({ path: "/callback/:id", params: { id: "google" } })).toBe("google");
  expect(methodOf({ path: "/sign-in/social", body: { provider: "apple" } })).toBe("apple");
  expect(methodOf({ path: "/sign-in/email-otp" })).toBe("email");
  expect(methodOf({ path: "/callback/:id", params: { id: "<b>" } })).toBe("unknown");
  expect(methodOf(null)).toBe("unknown");
});

describe.skipIf(!url)("a ban, with the real sign-in library", () => {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=ban_test" });
  const work: Promise<unknown>[] = [];
  let auth: Awaited<ReturnType<typeof createAuth>>;

  beforeAll(async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "a-test-secret-that-is-long-enough");
    await pool.query("drop schema if exists ban_test cascade; create schema ban_test");
    auth = await createAuth({ pool, background: (w) => void work.push(w) });
    await (await getMigrations(auth.options)).runMigrations();
    await migrate(pool);
    await pool.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ('awa', 'Awa', 'awa@example.com', true, now(), now())`);
  });
  afterAll(() => { vi.unstubAllEnvs(); return pool.end(); });

  const signIn = async () => (await auth.$context).internalAdapter.createSession("awa");

  test("a banned person cannot open a session until the ban is lifted", async () => {
    await signIn();
    await Promise.all(work);
    expect((await pool.query("select user_id from sign_ins")).rows).toEqual([{ user_id: "awa" }]);
    await ban(pool, "awa", "Stolen card");
    expect((await pool.query('select 1 from "session"')).rowCount).toBe(0);
    await expect(signIn()).rejects.toMatchObject({ body: { code: "BANNED_USER" } });
    expect((await pool.query('select 1 from "session"')).rowCount).toBe(0);
    await Promise.all(work);
    expect((await pool.query("select refused from sign_ins order by id")).rows.map((r) => r.refused)).toEqual([null, "banned"]);
    await unban(pool, "awa");
    await expect(signIn()).resolves.toMatchObject({ userId: "awa" });
  });

  test("a wrong email code is written down, but only for an account that exists", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "turnstile");
    const withCodes = await createAuth({ pool, background: (w) => void work.push(w), mail: async () => {} });
    // Email codes are closed to the outside, so the library is asked directly.
    const headers = { "content-type": "application/json", "user-agent": "okhttp/4", "x-forwarded-for": "203.0.113.9" };
    for (const email of ["Awa@example.com", "nobody@example.com"]) {
      const answer = await withCodes.handler(new Request("http://localhost:3000/api/auth/sign-in/email-otp", { method: "POST", headers, body: JSON.stringify({ email, otp: "000000" }) }));
      expect(answer.status).toBe(400);
    }
    await Promise.all(work);
    expect((await pool.query("select user_id, method, ip, user_agent from sign_ins where refused = 'code'")).rows).toEqual([{ user_id: "awa", method: "email", ip: "203.0.113.9", user_agent: "okhttp/4" }]);
  });

  test("Better Auth's own admin addresses stay closed", async () => {
    const api = createApp({ pool, getUser: makeGetUser(auth), payments: {}, payouts: {} } as never, auth);
    for (const path of ["ban-user", "set-role", "impersonate-user", "remove-user"]) await request(api).post(`/api/auth/admin/${path}`).send({ userId: "awa" }).expect(404);
    await request(api).get("/api/auth/admin/list-users").expect(404);
  });
});
