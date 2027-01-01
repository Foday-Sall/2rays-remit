import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { expect, test } from "vitest";
import { createApp } from "../../src/app.ts";

const dir = mkdtempSync(join(tmpdir(), "admin-"));
writeFileSync(join(dir, "index.html"), "<title>dashboard</title>");
const app = createApp({ pool: {}, adminDir: dir, getUser: async () => null } as never);

test("each dashboard address opens the dashboard", async () => {
  for (const path of ["/admin/", "/admin/activity", "/admin/customer/abc123?q=a.b"]) {
    expect((await request(app).get(path).expect(200)).text).toContain("dashboard");
  }
});

test("the API and missing files are not answered with a page", async () => {
  await request(app).get("/admin/api/summary").expect(401);
  expect((await request(app).get("/admin/assets/gone.js")).status).not.toBe(200);
  expect((await request(app).get("/admin/nothing.png")).status).not.toBe(200);
});
