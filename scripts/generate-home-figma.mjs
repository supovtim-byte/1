import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { escapeHtml as esc } from './next-doctors.mjs';
import { nextComponents, fill } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
import { sharedSections } from './next-shared-sections.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));

function renderCareCards(cards) {
  const lines = text => esc(text).replaceAll('\n', '<br>');
  return cards.map(card => {
    const caption = card.value ? '<figcaption><strong>' + esc(card.value) + '</strong><p>' + lines(card.description) + '</p><small>' + lines(card.note) + '</small></figcaption>' : '';
    return '<figure class="home-care-card' + (card.value ? ' home-care-stat' : '') + ' care-' + esc(card.id) + '"' + (card.desktopOnly ? ' data-care-desktop-only' : '') + '><img src="' + esc(card.image) + '" width="402" height="512" alt="' + esc(card.alt || '') + '" loading="lazy">' + caption + '</figure>';
  }).join('\n        ');
}

export function renderHomeFigma() {
  const content = json('data/metelitsa-2-home.json');
  const media = json('data/metelitsa-2-media.json');
  const common = nextComponents(media);
  const values = {
    ...common,
    ...sharedSections(media, common),
    VIDEO: esc(media.hero.video), POSTER: esc(media.hero.poster),
    CARE_COPY: esc(content.careCopy).replaceAll('\n\n', '</p><p class="home-care-continuation">'),
    CARE_CARDS: renderCareCards(content.careCards),
    SERVICE_OPTIONS: content.services.map((s, i) => `<li><a class="service-option${i ? '' : ' is-current'}" href="${s.href}" data-service="${s.id}"><img class="service-card-photo" data-src="${s.mobileImage || s.image}" alt=""><noscript><img class="service-card-photo" src="${s.mobileImage || s.image}" alt="" loading="lazy"></noscript><span>${esc(s.label)}</span><img class="service-arrow" src="assets/service-arrow.svg" width="16" height="16" alt=""></a></li>`).join('\n'),
    SERVICE_IMAGES: content.services.map((s, i) => `<img class="cover${i ? '' : ' is-current'}" data-service-image="${s.id}" data-src="${s.image}" alt="">${i ? '' : `<noscript><img class="cover is-current" src="${s.image}" alt="" loading="lazy"></noscript>`}`).join('\n'),
    FAQ_ITEMS: ['Desktop','Mobile'].map(view => `<div class="faq-list faq-list-${view.toLowerCase()}">${content.faqOrder.map(id => { const f = content.faq[id]; return `<details name="clinic-faq-${view.toLowerCase()}"><summary>${esc(f.question)}<span class="faq-icon" aria-hidden="true"></span></summary><p>${f.answer}</p></details>`; }).join('')}</div>`).join(''),
  };
  const result = fill(read('templates/home-figma.html'), values).replace(/[ \t]+$/gm, '');
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result), 'Unexpanded template slot');
  return nextServiceRoutes(result, {optimizeDoctors:false});
}
export function renderOptimizedHomeFigma() {
  const photos = json('data/metelitsa-2-home-images.json');
  return renderHomeFigma().replace(/\bsrc="([^"]+)"/g, (attr, src) => photos[src] ? `src="${photos[src]}"` : attr);
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'), 'Supported option: --check');
  const result = renderOptimizedHomeFigma();
  if (process.argv.includes('--check')) assert.equal(read('dist/index-figma.html'), result, 'Regenerate Figma homepage: npm run build');
  else fs.writeFileSync(path.join(root, 'dist/index-figma.html'), result);
  console.log(`${process.argv.includes('--check') ? 'Verified' : 'Generated'} isolated homepage index-figma.html.`);
}
