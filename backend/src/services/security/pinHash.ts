import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { env } from "../../config/env.ts";

const derive = promisify(scrypt) as (password: Buffer, salt: string, length: number) => Promise<Buffer>;
// PINs have their own secret, never changed once set. Without it the sign-in secret is used.
const secret = () => env("PIN_SECRET") || env("BETTER_AUTH_SECRET");
const keyed = (key = secret()) => createHmac("sha256", key);
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));

// A PIN is quick to guess, so the server secret is mixed in: a stolen database alone is not enough.
const hashWith = async (pin: string, salt: string, key?: string) => (await derive(keyed(key).update(pin).digest(), salt, 32)).toString("hex");

export async function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: await hashWith(pin, salt), digits: pin.length };
}

// "old" is a PIN saved before it had its own secret. It is saved again once typed right.
export async function matchPin(pin: string, saved: { salt: string; hash: string }): Promise<"yes" | "old" | "no"> {
  if (same(await hashWith(pin, saved.salt), saved.hash)) return "yes";
  const before = env("BETTER_AUTH_SECRET");
  return secret() !== before && same(await hashWith(pin, saved.salt, before), saved.hash) ? "old" : "no";
}

export const newCode = () => String(randomInt(1_000_000)).padStart(6, "0");
export const hashCode = (code: string, userId: string) => keyed().update(`pin-code:${userId}:${code}`).digest("hex");
export const isCode = (code: string, userId: string, hash: string) => same(hashCode(code, userId), hash);
