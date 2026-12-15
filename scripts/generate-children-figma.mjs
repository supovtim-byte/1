import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fill, nextComponents } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
import { renderHomeFigma } from './generate-home-figma.mjs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
const routeChrome = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
// Render the homepage through its own source so its cards, ratings, review
// selection and callback gallery stay identical as their shared data changes.
const home = renderHomeFigma();
const section = id => {
  const match = home.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[\\s\\S]*?<\\/section>`));
  assert.ok(match, `Missing homepage section ${id}`);
  return match[0];
};
const infoStart = home.indexOf('<div class="hero-aside">');
const infoEnd = home.indexOf('<a class="button button-primary hero-book"', infoStart);
assert.ok(infoStart > 0 && infoEnd > infoStart, 'Missing homepage hero information');
const mobileInfo = home.slice(infoStart, infoEnd).trim().replace('class="hero-aside"', 'class="hero-aside children-hero-aside"');
const controls = `<div class="carousel-controls" aria-label="Направления лечения"><button class="icon-button" type="button" data-prev aria-controls="children-services-track" aria-label="Назад"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button><button class="icon-button" type="button" data-next aria-controls="children-services-track" aria-label="Вперёд"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button></div>`;
const originalHtml = nextServiceRoutes(fill(read('templates/children-figma.html'), {
  HEADER:routeChrome(common.HEADER), FOOTER:common.FOOTER, DIALOGS:routeChrome(common.DIALOGS),
  SERVICE_CONTROLS:controls, HOME_HERO_INFO:mobileInfo,
  HOME_DOCTORS:section('doctors'), HOME_REVIEWS:section('reviews'), APPOINTMENT:section('appointment'),
}));
const optimizedPhotos = JSON.parse(read('data/metelitsa-2-children-images.json'));
const html = originalHtml.replace(/\bsrc="([^"]+)"/g, (attr, src) => optimizedPhotos[src] ? `src="${optimizedPhotos[src]}"` : attr);
const output = new URL('dist/detyam-figma.html', root);
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output,'utf8'), html, 'Regenerate children page');
else fs.writeFileSync(output, html);
console.log('Children Figma page ' + (process.argv.includes('--check') ? 'verified.' : 'generated.'));
