// Apple's client secret is a signed token, made from the .p8 key.
import { importPKCS8, SignJWT } from "jose";
import { env } from "../config/env.ts";

export async function appleProvider() {
  const bundleId = env("APPLE_CLIENT_ID", "com.tworays.remit");
  const webId = env("APPLE_SERVICES_ID", bundleId);
  const key = await importPKCS8(env("APPLE_PRIVATE_KEY").replace(/\\n/g, "\n"), "ES256");
  const clientSecret = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: env("APPLE_KEY_ID") })
    .setIssuer(env("APPLE_TEAM_ID"))
    .setSubject(webId)
    .setAudience("https://appleid.apple.com")
    .setIssuedAt()
    .setExpirationTime("180d") // Apple's maximum; restart the server before then
    .sign(key);
  return { clientId: webId, clientSecret, audience: [bundleId, webId] };
}
