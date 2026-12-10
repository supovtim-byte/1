import fs from 'node:fs';
import assert from 'node:assert/strict';
import { nextComponents } from './next-components.mjs';
import { temporaryRoutes, nextServiceRoutes } from './next-routes.mjs';
import { homeServiceImage } from './next-service-images.mjs';
import { renderNextReviews } from './next-reviews-page.mjs';
import { escapeHtml as esc } from './generate-doctors.mjs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const check = process.argv.includes('--check');
const write = (file, content) => {
  if (check) assert.equal(read(file), content, `Regenerate ${file}`);
  else fs.writeFileSync(new URL(file, root), content);
};
const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
const componentRoutes = html => html.replaceAll('href="#top"', 'href="index-figma.html"')
  .replaceAll('href="#about"', 'href="index-figma.html#about"');

// Only the Metelitsa 2 catalogue uses item-specific price links.
const services = JSON.parse(read('data/services.json')).services;
const priceTargets = JSON.parse(read('data/metelitsa-2-price-targets.json'));
const serviceCopy = JSON.parse(read('data/metelitsa-2-service-copy.json'));
function contextualPriceLinks(html) {
  return html.replace(/(<article class="direction-card" id="([^"]+)"[\s\S]*?<details class="direction-details">)([\s\S]*?)(<\/details>)/g, (_, start, id, list, end) => {
    const service = services.find(s => s.id === id);
    assert.ok(service, `Unknown catalog service ${id}`);
    const items = serviceCopy[id]?.catalogItems;
    if (items) {
      const links = items.map(item => {
        const target = priceTargets[id]?.[item.id];
        assert.ok(target, `Missing contextual target ${id}:${item.id}`);
        const query = target.rows.length ? '?price-rows=' + target.rows.join(',') : '';
        return `<li><a href="${esc(service.slug + query + '#' + target.anchor)}">${esc(item.title)}</a></li>`;
      }).join('\n');
      return start + list.replace(/<ul>[\s\S]*?<\/ul>/, '<ul>' + links + '</ul>') + end;
    }
    let index = 0;
    const links = list.replace(/<a href="([^"]+)">/g, (link, href) => {
      const item = service.items[index++];
      const target = priceTargets[id]?.[item?.id];
      assert.ok(target && href === service.slug + '#' + item.anchor, `Missing contextual target ${id}: ${href}`);
      const query = target.rows.length ? '?price-rows=' + target.rows.join(',') : '';
      return '<a href="' + service.slug + query + '#' + target.anchor + '">';
    });
    assert.equal(index, service.items.length);
    return start + links + end;
  });
}
const styles = new Set();
const toolbar = source => `<!-- next-mobile-toolbar:mobile-site-toolbar--floating${source === 'detyam.html' ? ' mobile-site-toolbar--light' : ''} -->`;
for (const [source, target] of temporaryRoutes) {
  if (source === 'reviews.html') { write('dist/' + target, nextServiceRoutes(renderNextReviews(common))); continue; }
  const legacy = read('dist/' + source);
  const bodyClasses = legacy.match(/<body class="([^"]+)">/)[1];
  let main = legacy.match(/<main\b[\s\S]*?<\/main>/)[0]
    .replace(/<main\b([^>]*)>/, (_, attrs) => {
      const classes = 'legacy-content ' + bodyClasses;
      return '<main' + (attrs.includes('class="') ? attrs.replace('class="', 'class="' + classes + ' ') : attrs + ' class="' + classes + '"') + '>';
    })
    // The former mobile logo was part of the header, not page content.
    .replace(/<a class="mobile-brand[^"]*"[^>]*>[\s\S]*?<\/a>/g, '');
  const isCatalog = source === 'doctors.html' || source === 'uslugi.html';
  if (isCatalog) {
    // The two catalogues use the shared booking drawer, not an inline form.
    main = main.replace(/\s*<section\b[^>]*\bid="appointment"[^>]*>[\s\S]*?<\/section>/, '');
  }
  if (source === 'uslugi.html') {
    main = contextualPriceLinks(main);
    // Only Metelitsa 2 uses the featured photos from its homepage.
    main = main.replace(/(<a class="direction-image-link" href="([^"]+)"[^>]*><img class="direction-photo" src=")[^"]+(")/g,
      (match, start, href, end) => homeServiceImage(href) ? start + homeServiceImage(href) + end : match);

    main = main.replace(/(<h1 id="catalog-title">)([^<]+)<\/h1>\s*(<a class="text-link catalog-price-link"[^>]*>[\s\S]*?<\/a>)/,
      (_, start, title, link) => `${start}${title} <sup>${link.replace(/(<a\b[^>]*>)[\s\S]*<\/a>/, '$1Смотреть цены</a>')}</sup></h1>`);
  }
  if (source === 'contacts.html') {
    // Requisites, license and founders are already published on the documents page.
    main = main.replace(/\s*<section class="contacts-requisites section-shell" id="requisites"[^>]*>[\s\S]*?<\/section>/, '');
  }
  if (source === 'detyam.html') {
    // The children's hero uses one heading and no rating/address overlay.
    main = main.replace(/(<h1 id="children-title">)<span class="hero-title-desktop">[\s\S]*?<\/span><span class="hero-title-mobile">([^<]+)<\/span><\/h1>/, '$1$2</h1>')
      .replace(/\s*<div class="hero-aside">[\s\S]*?<\/a>\s*<\/div>(?=\s*<\/div>\s*<\/section>)/, '');
  }
  const videoDialog = legacy.match(/<dialog\b[^>]*id="video-review-dialog"[\s\S]*?<\/dialog>/)?.[0] || '';
  const content = main.replace('</main>', videoDialog + '\n</main>');
  // Reuse original page-specific styles (scoped below) and scripts, not legacy chrome.
  let head = legacy.match(/<head>[\s\S]*?<\/head>/)[0]
    .replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g, (_, name) => {
      if (name === 'mobile-menu.css') return '';
      styles.add(name);
      return `<link rel="stylesheet" href="temporary-${name}?v=2">`;
    })
    .replace(/<script src="(?:site|search-index|contacts)\.js[^"]*" defer><\/script>/g, '')
    .replace('</head>', `  <link rel="stylesheet" href="next-common.css">\n  <link rel="stylesheet" href="temporary-layout.css?v=2">
  <script src="search-index-figma.js?v=20261205-pages" defer></script>
  <script src="next-common.js?v=20261205-mobile-burger" defer></script>
  <script src="temporary-content.js?v=1" defer></script>
</head>`);
  if (isCatalog) head = head.replace('</head>', `  <link rel="stylesheet" href="next-catalog-overrides.css?v=${source === 'uslugi.html' ? 5 : 3}">\n</head>`);
  if (source === 'contacts.html') head = head.replace('</head>', '  <link rel="stylesheet" href="next-contacts-overrides.css?v=2">\n</head>');
  const header = componentRoutes(common.HEADER).replaceAll('href="#appointment"', 'href="#booking-dialog"');
  const html = nextServiceRoutes(`<!doctype html>
<!-- Generated by scripts/generate-temporary-figma.mjs from ${source}. -->
<html lang="ru" class="metelitsa-next">
${head}
<body class="temporary-figma-page ${bodyClasses}">
  <a class="skip-link" href="#main">Перейти к содержанию</a>
${header}
${toolbar(source)}
${content}
${common.FOOTER}
${componentRoutes(common.DIALOGS)}
</body>
</html>
`);
  write('dist/' + target, html);
}

// Preserve legacy declarations and responsive rules, limiting selectors to the source
// main element. Root variables are local to that subtree, not shared with new chrome.
for (const name of styles) {
  const css = read('dist/' + name);
  const fonts = [];
  const animations = [];
  const withoutAnimations = css.replace(/@keyframes[^{}]+\{(?:[^{}]|\{[^{}]*\})*\}/g, rule => { animations.push(rule); return ''; });
  const scoped = withoutAnimations.replace(/@font-face\s*\{[^}]*\}/g, rule => { fonts.push(rule); return ''; })
    .replace(/:root:has\([^)]*\)(?:\s+[^{}]+)?\s*\{[^{}]*\}/g, '')
    .replace(/:root((?:\.[\w-]+|\[[^\]]+\])*)\s*\{/g,
      (_, state) => state ? `html${state} :scope {` : ':scope {')
    // Bare class rules do not match the scope root implicitly. The original
    // body/page custom properties and main layout need an explicit root match.
    .replace(/(^|\n)([ \t]*)(\.(?:[\w-]+-page|contacts-main|unified-service))(?=\s*\{)/g,
      (_, boundary, indent, selector) => boundary + indent + ':scope' + selector);
  write('dist/temporary-' + name, `/* Generated from ${name}; legacy main only. */\n${fonts.concat(animations).join('\n')}\n@scope (.legacy-content) {\n:scope { box-sizing:border-box; }\n${scoped}\n}\n`);
}
// The common stylesheet isolates the legacy main itself. Only the old
// content layout needs temporary-page overrides; chrome uses the shared file.
write('dist/temporary-layout.css', `/* Generated legacy layout overrides only. */
html.metelitsa-next:has(.legacy-content dialog[open]) { overflow:hidden; }
@media (600px < width <= 1200px) {
  .temporary-figma-page .legacy-content { --header-height:max(76px, calc(102 * 100vw / 1200)); }
}
@media (max-width:600px) {
  .temporary-figma-page main.legacy-content .catalog-heading { padding-block-start:var(--inner-mobile-heading-start); }
}
`);
// Retain the original inline form's behavior without installing a second site UI.
const legacyJS = read('dist/site.js').replaceAll('\r\n', '\n');
const formCode = legacyJS.slice(legacyJS.indexOf('const phone = document.querySelector("#appointment-phone");'), legacyJS.indexOf('function enableReviewDialog()'))
  .replaceAll('document.querySelector(', 'main.querySelector(')
  .replace('legacyUiReady.then(ui => ui.openMessage());', 'document.querySelector("#appointment-dialog").showModal();');
write('dist/temporary-content.js', `// Generated from the legacy inline form only; shared chrome uses next-common.js.
{
const main = document.querySelector('.legacy-content');
if (main.querySelector('#appointment-form')) {
${formCode}
}
}
`);
console.log(`${check ? 'Verified' : 'Generated'} ${temporaryRoutes.size} temporary Metelitsa 2 pages.`);


