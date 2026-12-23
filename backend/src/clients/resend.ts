import { requireEnv } from "../config/env.ts";

// Sends through Resend. Never throws: it runs without being awaited, so an error here would crash the server.
export async function sendMail(to: string, subject: string, text: string) {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${requireEnv("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: requireEnv("MAIL_FROM"), to, subject, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) console.error("Email send failed", res.status);
  } catch (e) {
    console.error("Email send failed", (e as Error).message);
  }
}
