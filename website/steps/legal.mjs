import fs from 'node:fs';
import { here } from './paths.mjs';
import { rules } from './rules.mjs';
import { iconLinks } from './icons.mjs';

// Terms and privacy as plain pages, readable without an account.
export async function legalPages(page, faces) {
  const { LEGAL, LEGAL_DATE } = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(here('../src/data/legalText.js'), 'utf8')));
  const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const style = page.match(/<style>[\s\S]*?<\/style>/)[0].replace('/*FONTS*/', () => faces);
  for (const [name, doc] of Object.entries(LEGAL)) {
    const body = doc.sections.map(([heading, text]) => `<h3 style="margin:28px 0 8px">${escape(heading)}</h3><p>${escape(text)}</p>`).join('\n');
    fs.writeFileSync(here(`dist/${name}.html`), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${rules}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(doc.title)} · 2Rays Remit</title>
${iconLinks}
${style}
</head>
<body>
<main><div class="wrap" style="max-width:780px;padding-top:32px;padding-bottom:56px">
<a href="/" style="color:var(--blue)">2Rays Remit</a>
<h2 style="margin:20px 0 6px">${escape(doc.title)}</h2>
<p class="small">Last updated ${LEGAL_DATE}</p>
${body}
</div></main>
</body>
</html>
`);
  }
}
