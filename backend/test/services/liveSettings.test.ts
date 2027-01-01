import { expect, test } from "vitest";
import { requireIdCheck } from "../../src/config/env.ts";

test("real cards are never taken while the ID check is off", () => {
  for (const key of ["sk_live_x", "rk_live_x"]) expect(() => requireIdCheck(key, "")).toThrow("KYC_KEY");
  expect(() => requireIdCheck("sk_live_x", "11".repeat(32))).not.toThrow();
  expect(() => requireIdCheck("sk_test_x", "")).not.toThrow();
});
