import { generateKeyPair, SignJWT } from "jose";
import request from "supertest";
import { describe, expect, test } from "vitest";
import { createApp } from "../../../src/app.ts";
import { cloudflareAccess } from "../../../src/clients/cloudflareAccess.ts";
import type { Deps } from "../../../src/deps.ts";
import { dashboard, url } from "../../helpers/dashboard.ts";

const team = "team.cloudflareaccess.com", aud = "our-dashboard", boss = "boss@example.com";
const keys = await generateKeyPair("RS256");
const pass = (issuedAt: number) =>
  new SignJWT({ email: boss }).setProtectedHeader({ alg: "RS256" }).setIssuedAt(issuedAt).setIssuer(`https://${team}`).setAudience(aud).setExpirationTime("1h").sign(keys.privateKey);

describe.skipIf(!url)("signing out of the dashboard", () => {
  const { pool } = dashboard("dashboard_signout_test");

  test("a pass copied before signing out is refused, and a new sign-in works", async () => {
    const api = createApp({ pool, adminEmails: [boss], access: cloudflareAccess(team, aud, async () => keys.publicKey) } as unknown as Deps);
    const now = Math.floor(Date.now() / 1000);
    const old = await pass(now - 60);
    const ask = (token: string) => request(api).get("/admin/api/audit").set("cf-access-jwt-assertion", token);
    await ask(old).expect(200);
    await request(api).post("/admin/api/sign-out").set("cf-access-jwt-assertion", old).expect(200);
    await ask(old).expect(401);
    await ask(await pass(now + 5)).expect(200);
  });
});
