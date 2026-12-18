import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fill, nextComponents } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
import { sharedSections } from './next-shared-sections.mjs';

import { homeServiceImage } from './next-service-images.mjs';
const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const media = JSON.parse(read('data/metelitsa-2-media.json'));
const common = nextComponents(media);
const routeChrome = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
const controls = `<div class="carousel-controls" aria-label="Направления лечения"><button class="icon-button" type="button" data-prev aria-controls="children-services-track" aria-label="Назад"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button><button class="icon-button" type="button" data-next aria-controls="children-services-track" aria-label="Вперёд"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button></div>`;
const originalHtml = nextServiceRoutes(fill(read('templates/children-figma.html'), {
  HEADER:routeChrome(common.HEADER), FOOTER:common.FOOTER, DIALOGS:routeChrome(common.DIALOGS),
  SERVICE_CONTROLS:controls, SLEEP_IMAGE:homeServiceImage('lechenie-vo-sne.html'),
  ...sharedSections(media, common, { children: true }),
}));
const optimizedPhotos = JSON.parse(read('data/metelitsa-2-children-images.json'));
const html = originalHtml.replace(/\bsrc="([^"]+)"/g, (attr, src) => optimizedPhotos[src] ? `src="${optimizedPhotos[src]}"` : attr);
const output = new URL('dist/detyam-figma.html', root);
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output,'utf8'), html, 'Regenerate children page');
else fs.writeFileSync(output, html);
console.log('Children Figma page ' + (process.argv.includes('--check') ? 'verified.' : 'generated.'));
