import fs from 'node:fs';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const source = fs.readFileSync(new URL('dist/home-new.css', root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const scope = 'body.service-home-decks .service-home-deck:is(#doctors,#reviews)';
function select(css) {
  let out = '', cursor = 0;
  while (cursor < css.length) {
    const open = css.indexOf('{', cursor); if (open < 0) break;
    let end = open + 1, depth = 1;
    while (depth && end < css.length) { if (css[end] === '{') depth++; if (css[end] === '}') depth--; end++; }
    const selector = css.slice(cursor, open).trim(), body = css.slice(open + 1, end - 1); cursor = end;
    if (selector.startsWith('@media')) { const child = select(body); if (child) out += `${selector} {\n${child}}\n`; }
    else if (selector.includes('.home-new-page') && /doctor|review|home-deck|\.carousel|\.section-heading/.test(selector) && !/rating/.test(selector)) {
      const mapped = selector.replaceAll('.home-new-page #reviews', 'body.service-home-decks #reviews.service-home-deck').replaceAll('.home-new-page #doctors', 'body.service-home-decks #doctors.service-home-deck').replaceAll('.home-new-page', scope);
      out += `${mapped} {${body}}\n`;
    }
  }
  return out;
}
const css = `/* Generated from home-new.css; change the shared source, then npm run build. */
${scope} { --home-inset: max(24px, calc(40 * var(--unit))); --inside: max(20px, calc(40 * var(--unit))); --body: max(14px, calc(19 * var(--unit))); --small: max(11px, calc(16 * var(--unit))); --title: max(30px, calc(54 * var(--unit))); --radius: max(22px, calc(40 * var(--unit))); position: relative; left: 50%; transform: translateX(-50%); inline-size: calc(100vw - 2 * var(--home-inset)); max-inline-size: none; margin: max(80px, calc(145 * var(--unit))) 0 0; }
${scope} .section-heading { padding-inline: var(--inside); margin-block-end: max(25px, calc(35 * var(--unit))); }
${scope} h2 { font-size: var(--title); font-weight: 500; line-height: 1.1; letter-spacing: -.03em; }
${scope} .doctor-card :is(h3,p) { margin-inline: 0; padding-inline: var(--inside); }
${scope} .home-deck-footer { display: flex; align-items: center; justify-content: space-between; gap: 20px; }
${scope} .home-deck-footer .deck-more { margin: 0; font-size: var(--body); }
${scope} .carousel { grid-auto-columns: var(--card-width); }
${scope} .review-card { background: var(--panel); }
${scope} .review-card--interactive { transition: background-color .22s ease; }
${scope} .review-card--interactive:hover { background: color-mix(in srgb, var(--panel) 94%, var(--ink)); }
@media(max-width:600px) {
 ${scope} { --home-inset: var(--edge); --title: clamp(27px,8.333vw,36px); --body: 16px; --large: var(--body); --inside: calc(20 * var(--mobile-unit)); --small: 12px; --radius: var(--mobile-radius); margin-block-start: 70px; }
 ${scope} .section-heading { padding-inline: var(--mobile-gutter); margin-block-end: 20px; }
 ${scope} .doctor-track { grid-auto-columns: calc(290 * var(--mobile-unit)); }
 ${scope} .review-track { grid-auto-columns: calc(300 * var(--mobile-unit)); }
 ${scope} .carousel { margin-inline: calc(-1 * var(--edge)); padding-inline: var(--edge); scroll-padding-inline: var(--edge); }
 ${scope} .carousel-controls { display: none; }
}
${select(source)}`;
const target = new URL('dist/service-decks.css', root);
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(target, 'utf8'), css, 'Regenerate service deck CSS');
else fs.writeFileSync(target, css);
