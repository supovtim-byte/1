import fs from 'node:fs';
import assert from 'node:assert/strict';
import { nextComponents } from './next-components.mjs';
import { temporaryRoutes, nextServiceRoutes } from './next-routes.mjs';
import { homeServiceImage } from './next-service-images.mjs';
import { renderNextReviews } from './next-reviews-page.mjs';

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
function contextualPriceLinks(html) {
  return html.replace(/(<article class="direction-card" id="([^"]+)"[\s\S]*?<details class="direction-details">)([\s\S]*?)(<\/details>)/g, (_, start, id, list, end) => {
    const service = services.find(s => s.id === id);
    assert.ok(service, `Unknown catalog service ${id}`);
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
const toolbar = standard => `<div class="temporary-mobile-toolbar${standard ? ' temporary-mobile-toolbar--standard' : ''}"><a href="index-figma.html" aria-label="Метелица — на главную"><img src="assets/лого.svg" width="241" height="41" alt="Метелица"></a>${standard ? '' : '<a class="button button-primary temporary-mobile-book" href="#booking-dialog" data-book><span class="button-label">записаться</span></a>'}<button type="button" data-mobile-menu aria-label="Открыть меню" aria-haspopup="dialog" aria-expanded="false" aria-controls="mobile-navigation"><span class="menu-icon" aria-hidden="true"></span></button></div>`;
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
    .replace('</head>', `  <link rel="stylesheet" href="temporary-next-common.css?v=2">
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
${toolbar(isCatalog || source === 'detyam.html')}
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
// Scope the existing common styles away from the legacy main. This generated
// derivative updates whenever the shared source changes; no component is forked.
const nextCSS = read('dist/next-common.css').replaceAll('@scope (.metelitsa-next)', '@scope (.metelitsa-next) to (.legacy-content)')
  .replaceAll('@scope (.metelitsa-next.accessibility-mode)', '@scope (.metelitsa-next.accessibility-mode) to (.legacy-content)');
write('dist/temporary-next-common.css', `/* Generated from next-common.css. */
${nextCSS}
html.metelitsa-next:has(.legacy-content dialog[open]) { overflow:hidden; }
@media (600px < width <= 1200px) {
  .temporary-figma-page .legacy-content { --header-height:max(76px, calc(102 * 100vw / 1200)); }
}
.temporary-mobile-toolbar { display:none; }
@media (max-width:600px) {
  .temporary-mobile-toolbar { display:flex; align-items:center; justify-content:space-between; position:absolute; z-index:10; inset:20px 15px auto 20px; }
  .temporary-mobile-toolbar { gap:8px; }
  .temporary-mobile-toolbar > a:first-child { inline-size:175px; min-inline-size:0; margin-inline-end:auto; }
  .temporary-mobile-toolbar .temporary-mobile-book { flex:none; font-size:13px; min-block-size:40px; padding:8px 12px; }
  .temporary-mobile-toolbar button { flex:none; display:grid; place-items:center; inline-size:44px; block-size:44px; background:var(--panel); }
  .temporary-mobile-toolbar--standard { inset-block-start:13px; }
  .temporary-mobile-toolbar--standard button { inline-size:56px; block-size:56px; background:var(--mobile-menu-first-screen-bg,transparent); }
  .temporary-figma-page.children-page .temporary-mobile-toolbar--standard .menu-icon { background:var(--white); }
  .temporary-figma-page.children-page .temporary-mobile-toolbar a img { filter:brightness(0) invert(1); }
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


