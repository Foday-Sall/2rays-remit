import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

// Who Cloudflare Access proved and when, or null when the pass is missing, old or not ours.
export type AccessPass = { email: string; issuedAt: number };
export type AccessCheck = (pass: string) => Promise<AccessPass | null>;

export function cloudflareAccess(team: string, audience: string, keys?: JWTVerifyGetKey): AccessCheck {
  const issuer = `https://${team}`;
  const signers = keys ?? createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
  return async (pass) => {
    try {
      const { payload } = await jwtVerify(pass, signers, { issuer, audience, algorithms: ["RS256"] });
      return typeof payload.email === "string" ? { email: payload.email.toLowerCase(), issuedAt: payload.iat ?? 0 } : null;
    } catch {
      return null;
    }
  };
}
