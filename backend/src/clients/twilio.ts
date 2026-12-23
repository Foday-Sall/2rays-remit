import { requireEnv } from "../config/env.ts";

// Twilio Verify makes and checks the code itself and handles US sender registration for us.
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

// Never throws: sendCode runs without being awaited, so an error here would crash the server.
export async function sendCode(phoneNumber: string) {
  try {
    const res = await call("Verifications", { To: phoneNumber, Channel: "sms" });
    if (!res.ok) console.error("Twilio send failed", res.status);
  } catch (e) {
    console.error("Twilio send failed", (e as Error).message);
  }
}

export async function checkCode(phoneNumber: string, code: string) {
  try {
    const res = await call("VerificationCheck", { To: phoneNumber, Code: code });
    return res.ok && (await res.json()).status === "approved";
  } catch (e) {
    console.error("Twilio check failed", (e as Error).message);
    return false;
  }
}
