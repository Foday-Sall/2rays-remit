import { generateKeyPair, SignJWT } from "jose";
import request from "supertest";
import { describe, expect, test } from "vitest";
import { createApp } from "../../../src/app.ts";
import { cloudflareAccess } from "../../../src/clients/cloudflareAccess.ts";
import type { Deps } from "../../../src/deps.ts";
import { requireAdmin } from "../../../src/middleware/requireAdmin.ts";
import express from "express";

const team = "team.cloudflareaccess.com", aud = "our-dashboard";
const ours = await generateKeyPair("RS256"), theirs = await generateKeyPair("RS256");
const pass = (email: string, { key = ours.privateKey, audience = aud, issuer = `https://${team}`, expires = "1h" } = {}) =>
  new SignJWT({ email }).setProtectedHeader({ alg: "RS256" }).setIssuedAt().setIssuer(issuer).setAudience(audience).setExpirationTime(expires).sign(key);
const access = cloudflareAccess(team, aud, async () => ours.publicKey);
const pool = { query: async () => ({ rowCount: 0 }) } as unknown as Deps["pool"]; // nobody has signed out

describe("the dashboard behind Cloudflare Access", () => {
  // A Google session for the admin, to show it is no longer enough on its own.
  const getUser: Deps["getUser"] = async () => ({ id: "boss", email: "boss@example.com", emailVerified: true, phoneVerified: true, signedInAt: Date.now() });
  const app = express().use(requireAdmin({ getUser, access, pool, adminEmails: ["boss@example.com"] }), (_req, res) => void res.json({ admin: res.locals.admin }));
  const enter = async (value?: string) => (value ? request(app).get("/").set("cf-access-jwt-assertion", value) : request(app).get("/"));

  test("lets in the listed email with our own pass", async () => {
    const res = await enter(await pass("Boss@Example.com"));
    expect([res.status, res.body.admin]).toEqual([200, "boss@example.com"]);
  });

  test("refuses no pass, a forged one, another app's, an old one and another person", async () => {
    expect((await enter()).status).toBe(401);
    expect((await enter("not-a-pass")).status).toBe(401);
    expect((await enter(await pass("boss@example.com", { key: theirs.privateKey }))).status).toBe(401);
    expect((await enter(await pass("boss@example.com", { audience: "another" }))).status).toBe(401);
    expect((await enter(await pass("boss@example.com", { issuer: "https://other.cloudflareaccess.com" }))).status).toBe(401);
    expect((await enter(await pass("boss@example.com", { expires: "-1m" }))).status).toBe(401);
    expect((await enter(await pass("awa@example.com"))).status).toBe(403);
  });

  test("the API accepts dashboard changes only from the dashboard's own address", async () => {
    const api = createApp({ getUser, access, adminEmails: ["boss@example.com"], adminOrigin: "https://admin.example.com", allowedOrigins: ["https://admin.example.com"] } as unknown as Deps);
    await request(api).post("/admin/api/anything").set("Origin", "https://example.com").expect(403);
    await request(api).post("/admin/api/anything").set("Origin", "https://admin.example.com").expect(401);
  });
});
