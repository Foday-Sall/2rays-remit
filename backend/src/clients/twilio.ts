import { requireEnv } from "../config/env.ts";
import { logger } from "../services/system/logger.ts";

const call = (path: string, form: Record<string, string>) => {
  const sid = requireEnv("TWILIO_ACCOUNT_SID");
  const login = Buffer.from(`${sid}:${requireEnv("TWILIO_AUTH_TOKEN")}`).toString("base64");
  const service = requireEnv("TWILIO_VERIFY_SERVICE_SID");
  return fetch(`https://verify.twilio.com/v2/Services/${service}/${path}`, {
    method: "POST",
    headers: { Authorization: `Basic ${login}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
    signal: AbortSignal.timeout(10000),
  });
};

// Never throws: nobody waits for it, so an error would stop the server.
export async function sendCode(phoneNumber: string) {
  try {
    const res = await call("Verifications", { To: phoneNumber, Channel: "sms" });
    if (!res.ok) logger.error({ status: res.status }, "Twilio send failed");
  } catch (e) {
    logger.error({ reason: (e as Error).message }, "Twilio send failed");
  }
}

export async function checkCode(phoneNumber: string, code: string) {
  try {
    const res = await call("VerificationCheck", { To: phoneNumber, Code: code });
    return res.ok && (await res.json()).status === "approved";
  } catch (e) {
    logger.error({ reason: (e as Error).message }, "Twilio check failed");
    return false;
  }
}
