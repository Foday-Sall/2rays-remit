import { readdirSync, readFileSync } from "node:fs";
import request from "supertest";
import { describe, expect, test } from "vitest";
import { as, boss, dashboard, url } from "../helpers/dashboard.ts";

// Read from the code, so a new address is checked here without anyone adding it.
const folder = new URL("../../src/routes/", import.meta.url);
const doors = readdirSync(folder, { recursive: true }).map(String).filter((f) => f.endsWith(".ts")).flatMap((file) =>
  [...readFileSync(new URL(file, folder), "utf8").matchAll(/\.(get|post|put|delete)\("(\/[^"]*)"/g)].map(([, method, path]) => ({
    method: method as "get" | "post" | "put" | "delete",
    path: (file.startsWith("dashboard") ? "/admin/api" : "") + path.replace(/:\w+/g, "x"),
  })));

const OPEN_TO_ALL = ["/health", "/pricing", "/quote", "/webhooks/stripe", "/webhooks/waychit", "/telegram/webhook"];
const isAdmin = (path: string) => path.startsWith("/admin/api");

describe.skipIf(!url)("every address of the API", () => {
  const { now } = dashboard("every_door_test");
  const closed = doors.filter((d) => !OPEN_TO_ALL.includes(d.path));
  const knock = async (only: typeof doors, who: Record<string, string>) => {
    const answers: string[] = [];
    for (const { method, path } of only) answers.push(`${method} ${path} ${(await request(now.api)[method](path).set(who).send({})).status}`);
    return answers;
  };
  const all = (only: typeof doors, status: number) => only.map(({ method, path }) => `${method} ${path} ${status}`);

  test("the list is complete enough to mean something", () => {
    expect(closed.length).toBeGreaterThan(45);
    expect(OPEN_TO_ALL.every((path) => doors.some((d) => d.path === path))).toBe(true);
  });

  test("signed out, every other address says 401", async () => {
    expect(await knock(closed, {})).toEqual(all(closed, 401));
  });

  test("a customer gets 403 on every dashboard address", async () => {
    const admin = closed.filter((d) => isAdmin(d.path));
    expect(await knock(admin, as("u1"))).toEqual(all(admin, 403));
  });

  test("an admin's email that was never proven, or an old sign-in, opens nothing", async () => {
    const admin = closed.filter((d) => isAdmin(d.path));
    expect(await knock(admin, { ...boss, "x-unproven": "yes" })).toEqual(all(admin, 403));
    expect(await knock(admin, { ...boss, "x-stale": "yes" })).toEqual(all(admin, 401));
  });
});
