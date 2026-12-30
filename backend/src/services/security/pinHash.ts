import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { env } from "../../config/env.ts";

const derive = promisify(scrypt) as (password: Buffer, salt: string, length: number) => Promise<Buffer>;
const keyed = () => createHmac("sha256", env("BETTER_AUTH_SECRET"));
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));

// 4 digits are quick to guess, so the server secret is mixed in: a stolen database alone is not enough.
const hashWith = async (pin: string, salt: string) => (await derive(keyed().update(pin).digest(), salt, 32)).toString("hex");

export async function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: await hashWith(pin, salt) };
}
export const isPin = async (pin: string, saved: { salt: string; hash: string }) => same(await hashWith(pin, saved.salt), saved.hash);

export const newCode = () => String(randomInt(1_000_000)).padStart(6, "0");
export const hashCode = (code: string, userId: string) => keyed().update(`pin-code:${userId}:${code}`).digest("hex");
export const isCode = (code: string, userId: string, hash: string) => same(hashCode(code, userId), hash);
