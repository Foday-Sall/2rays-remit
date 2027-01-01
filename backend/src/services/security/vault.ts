import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const SEAL = { authTagLength: 16 }; // a shorter seal is easier to forge, so it is refused

// Encrypted, so a copy of the database alone shows no ID photos.
export function vault(keyHex: string) {
  if (!/^[0-9a-f]{64}$/i.test(keyHex)) throw new Error("KYC_KEY must be 64 hex characters (openssl rand -hex 32)");
  const key = Buffer.from(keyHex, "hex");
  return {
    // The owner's id is signed in, so one person's photo cannot be swapped onto another's row.
    seal(plain: Buffer, owner: string) {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv, SEAL).setAAD(Buffer.from(owner));
      const body = Buffer.concat([cipher.update(plain), cipher.final()]);
      return Buffer.concat([iv, cipher.getAuthTag(), body]);
    },
    open(sealed: Buffer, owner: string) {
      const cipher = createDecipheriv("aes-256-gcm", key, sealed.subarray(0, 12), SEAL).setAAD(Buffer.from(owner));
      cipher.setAuthTag(sealed.subarray(12, 28));
      return Buffer.concat([cipher.update(sealed.subarray(28)), cipher.final()]);
    },
  };
}
export type Vault = ReturnType<typeof vault>;

// Only real JPEG or PNG bytes are kept, whatever the sender calls them.
export function imageType(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  return null;
}
