import { createHmac, randomUUID } from "node:crypto";
import { getMigrations } from "better-auth/db/migration";
import pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import { createAuth } from "../../src/auth/createAuth.ts";
import { makeGetUser } from "../../src/auth/getUser.ts";
import { migrate } from "../../src/db/migrate.ts";
import { makeAddressLimiter } from "../../src/middleware/rateLimit.ts";
import { safeError } from "../../src/services/system/logger.ts";

const url = process.env.TEST_DATABASE_URL;
const secret = "a-test-secret-that-is-long-enough";
const own = "http://localhost:3000", customerSite = "https://web.example.com";

describe.skipIf(!url)("the doors of the API, with the real sign-in library", () => {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=safety_test" });
  let api: ReturnType<typeof createApp>;

  const session = async (userId: string) => {
    const token = randomUUID();
    await pool.query(`insert into "session" (id, token, "userId", "expiresAt", "createdAt", "updatedAt") values ($1, $2, $3, now() + interval '7 days', now(), now())`, [randomUUID(), token, userId]);
    return `better-auth.session_token=${encodeURIComponent(`${token}.${createHmac("sha256", secret).update(token).digest("base64")}`)}`;
  };

  beforeAll(async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", secret);
    vi.stubEnv("BETTER_AUTH_URL", own);
    vi.stubEnv("GOOGLE_WEB_CLIENT_ID", "client");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    await pool.query("drop schema if exists safety_test cascade; create schema safety_test");
    const auth = await createAuth({ pool, background: () => {}, mail: async () => {} });
    await (await getMigrations(auth.options)).runMigrations();
    await migrate(pool);
    await pool.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ('awa', 'Awa', 'awa@example.com', true, now(), now()), ('boss', 'Boss', 'boss@example.com', true, now(), now())`);
    api = createApp({ pool, getUser: makeGetUser(auth), allowedOrigins: [own, customerSite], adminOrigin: own, adminEmails: ["boss@example.com"], payments: {}, payouts: {} } as never, auth);
  });
  afterAll(() => { vi.unstubAllEnvs(); return pool.end(); });

  test("a session opens the app, and signing out ends it on the server", async () => {
    const cookie = await session("awa");
    await request(api).get("/pin").expect(401);
    const answer = await request(api).get("/pin").set("Cookie", cookie).expect(200);
    expect(answer.headers["cache-control"]).toBe("no-store");
    expect((await request(api).get("/api/auth/get-session").set("Cookie", cookie)).body.user.email).toBe("awa@example.com");
    await request(api).post("/api/auth/sign-out").set("Cookie", cookie).set("Origin", own).expect(200);
    await request(api).get("/pin").set("Cookie", cookie).expect(401);
  });

  test("only the sign-in calls our apps use are open", async () => {
    const cookie = await session("awa");
    // A strange kind of request must not reach the sign-in library, which fails on some of them.
    for (const kind of ["trace", "put", "delete", "patch"] as const) await request(api)[kind]("/api/auth/get-session").expect(404);
    for (const path of ["list-sessions", "list-accounts", "account-info"]) await request(api).get(`/api/auth/${path}`).set("Cookie", cookie).expect(404);
    for (const path of ["update-user", "link-social", "get-access-token", "sign-up/email", "change-password", "update-session"]) {
      await request(api).post(`/api/auth/${path}`).set("Cookie", cookie).set("Origin", own).send({ name: "x" }).expect(404);
    }
    // off without a Turnstile key
    await request(api).post("/api/auth/email-otp/send-verification-otp").set("Origin", own).send({ email: "x@example.com", type: "sign-in" }).expect(404);
    for (const path of ["sign-in/email-otp", "phone-number/send-otp", "phone-number/verify"]) await request(api).post(`/api/auth/${path}`).set("Cookie", cookie).set("Origin", own).send({}).expect(404);
    for (const callbackURL of ["com.tworays.remit:///", " COM.TWORAYS.REMIT://x"]) await request(api).post("/api/auth/sign-in/social").set("Origin", own).send({ provider: "google", callbackURL }).expect(400);
    const google = await request(api).post("/api/auth/sign-in/social").set("Origin", own).send({ provider: "google", callbackURL: `${own}/login/` }).expect(200);
    expect(google.body.url).toMatch(/^https:\/\/accounts\.google\.com\//);
  });

  test("a huge body is refused before it is read into memory", async () => {
    for (const path of ["/api/auth/sign-in/social", "/webhooks/waychit"]) {
      await request(api).post(path).set("Origin", own).set("content-type", "application/json").send(`{"provider":"${"x".repeat(200_000)}"}`).expect(413);
    }
  });

  test("the customer site can neither read nor change the dashboard, even as an admin", async () => {
    const cookie = await session("boss");
    await request(api).get("/admin/api/audit").set("Cookie", cookie).expect(200);
    await request(api).get("/admin/api/audit").set("Cookie", cookie).set("Origin", own).expect(200);
    for (const path of ["/admin/api/audit", "/ADMIN/api/audit"]) {
      const { headers } = await request(api).get(path).set("Cookie", cookie).set("Origin", customerSite).expect(403);
      expect(headers["access-control-allow-origin"]).toBeUndefined();
    }
    expect((await request(api).get("/pin").set("Cookie", cookie).set("Origin", customerSite)).headers["access-control-allow-origin"]).toBe(customerSite);
  });

  test("one address cannot use up the server, but Stripe is always heard", async () => {
    const small = createApp({ pool, getUser: async () => null, perAddress: makeAddressLimiter(3), payments: { verifyWebhook: () => null }, payouts: {} } as never);
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await request(small).get("/health")).status);
    expect(codes).toEqual([200, 200, 200, 429, 429]);
    await request(small).post("/webhooks/stripe").send("{}").expect(400);
  });
});

test("the log keeps what helps to find a fault, never the customer's details", () => {
  const e = Object.assign(new Error("No such customer"), { code: "resource_missing", statusCode: 404, requestId: "req_1", raw: { client_secret: "pi_1_secret_2", email: "awa@example.com" }, detail: "Key (email)=(awa@example.com)" });
  const kept = JSON.stringify(safeError(e));
  expect(kept).toContain("req_1");
  expect(kept).not.toMatch(/awa@example|secret_2/);
  expect(safeError("plain")).toEqual({ message: "plain" });
});
