import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

// The email Cloudflare Access proved, or null when the pass is missing, old or not ours.
export type AccessCheck = (pass: string) => Promise<string | null>;

export function cloudflareAccess(team: string, audience: string, keys?: JWTVerifyGetKey): AccessCheck {
  const issuer = `https://${team}`;
  const signers = keys ?? createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
  return async (pass) => {
    try {
      const { payload } = await jwtVerify(pass, signers, { issuer, audience, algorithms: ["RS256"] });
      return typeof payload.email === "string" ? payload.email.toLowerCase() : null;
    } catch {
      return null;
    }
  };
}
