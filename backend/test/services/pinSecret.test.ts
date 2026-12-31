import { afterEach, describe, expect, test, vi } from "vitest";
import { hashCode, hashPin, isCode, matchPin } from "../../src/services/security/pinHash.ts";

describe("the PIN's own secret", () => {
  afterEach(() => vi.unstubAllEnvs());
  const use = (signIn: string, pin = "") => { vi.stubEnv("BETTER_AUTH_SECRET", signIn); vi.stubEnv("PIN_SECRET", pin); };

  test("an older PIN still works, and a new one no longer depends on the sign-in secret", async () => {
    use("sign-in-secret");
    const old = await hashPin("4821");
    use("sign-in-secret", "pin-secret");
    expect(await matchPin("4821", old)).toBe("old");
    expect(await matchPin("1111", old)).toBe("no");
    const fresh = await hashPin("4821");
    use("another-sign-in-secret", "pin-secret");
    expect(await matchPin("4821", fresh)).toBe("yes");
    use("sign-in-secret");
    expect(await matchPin("4821", fresh)).toBe("no");
    expect(isCode("123456", "u1", hashCode("123456", "u1"))).toBe(true);
  });
});
