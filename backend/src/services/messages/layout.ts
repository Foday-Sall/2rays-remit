// The test site for now. Move both to 2raysremit.com when the web app lives there.
const LOGO = "https://api.2raysremit.com/login/email-logo.png";
const APP = "https://api.2raysremit.com/app";
export const HELP = "info@2raysremit.com";

export type Message = { subject: string; text: string; html: string; repeats?: boolean };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const p = (body: string, style = "font-size:16px;color:#4a5070") => `<p style="margin:0 0 20px;line-height:1.6;${style}">${body}</p>`;

// code is shown large in place of the button.
export function layout(subject: string, heading: string, lines: string[], button: string, footer: string, code = ""): Message {
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#ffffff;${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;text-align:left"><tr><td>
<img src="${LOGO}" width="66" height="66" alt="2Rays Remit" style="display:block;margin:0 0 24px -8px">
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.3;letter-spacing:-0.4px;color:#101938">${esc(heading)}</h1>
${lines.map((line) => p(esc(line))).join("\n")}
${code
  ? `<div style="background:#f4f6fb;border-radius:16px;padding:18px 0;text-align:center;font-size:34px;font-weight:700;letter-spacing:10px;color:#101938">${esc(code)}</div>`
  : `<a href="${APP}" style="display:inline-block;margin-top:4px;background:#101938;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:14px 28px;border-radius:999px">${esc(button)}</a>`}
<div style="border-top:1px solid #e8eaf2;margin:32px 0 18px"></div>
${p(esc(footer), "font-size:13px;color:#8a90ab")}
</td></tr></table></td></tr></table></body></html>`;
  const text = `${heading}\n\n${lines.join("\n\n")}\n\n${code || `${button}: ${APP}`}\n\n${footer}`;
  return { subject, html, text };
}
