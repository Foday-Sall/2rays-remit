const SITE = "https://2raysremit.com";
const APP = `${SITE}/app`;
export const HELP = "info@2raysremit.com";

export type Message = { subject: string; text: string; html: string; repeats?: boolean };
// The drawings are in website/public/email. Email apps cannot show SVG.
type Art = "welcome" | "paid" | "delivered" | "refunded" | "code" | "lock" | "phone" | "id" | "closed";
type Content = { subject: string; art: Art; heading: string; lines: string[]; footer: string; button?: string; code?: string; rows?: [string, string][] };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = "#101938";

const row = ([name, value]: [string, string], i: number) => {
  const cell = `padding:14px 0;font-size:16px;line-height:1.4;${i ? "border-top:1px solid #eceef4;" : ""}`;
  return `<tr><td align="left" style="${cell}color:#6b7188">${esc(name)}</td><td align="right" style="${cell}color:${INK};font-weight:600">${esc(value)}</td></tr>`;
};
const table = (rows: [string, string][]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 28px">${rows.map(row).join("")}</table>`;
const bigCode = (code: string) => `<div style="margin:8px 0 0;padding-left:10px;font-size:40px;line-height:1.3;font-weight:700;letter-spacing:10px;color:${INK}">${esc(code)}</div>`;
const link = (button: string) => `<a href="${APP}" style="display:inline-block;margin-top:4px;background:${INK};color:#ffffff;text-decoration:none;font-size:17px;font-weight:600;padding:15px 30px;border-radius:12px">${esc(button)}</a>`;

export function layout({ subject, art, heading, lines, footer, button, code, rows = [] }: Content): Message {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#ffffff;${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:36px 24px 48px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:420px"><tr><td align="center" style="text-align:center">
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr>
<td><img src="${SITE}/login/email-logo.png" width="52" height="52" alt="" style="display:block"></td>
<td style="padding-left:4px;font-size:22px;font-weight:700;letter-spacing:-0.3px;color:${INK}">2Rays Remit</td>
</tr></table>
<img src="${SITE}/email/${art}.png" width="112" height="112" alt="" style="display:block;margin:44px auto 36px">
<h1 style="margin:0 0 14px;font-size:28px;line-height:1.25;letter-spacing:-0.5px;color:${INK}">${esc(heading)}</h1>
${lines.map((line) => `<p style="margin:0 0 22px;font-size:17px;line-height:1.55;color:#3d435c;text-wrap:balance">${esc(line)}</p>`).join("\n")}
${rows.length ? table(rows) : ""}${code ? bigCode(code) : ""}${button ? link(button) : ""}
<p style="margin:40px 0 0;font-size:14px;line-height:1.6;color:#7a8097">${esc(footer)}</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = [heading, ...lines, rows.map((r) => r.join(": ")).join("\n"), code, button && `${button}: ${APP}`, footer].filter(Boolean).join("\n\n");
  return { subject, html, text };
}
