import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fill, nextComponents } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
import { loadDoctors, renderCard, escapeHtml as esc } from './generate-doctors.mjs';
const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
const routeChrome = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
const controls = (id, label) => `<div class="carousel-controls children-carousel-controls" aria-label="${label}"><span class="children-carousel-art" aria-hidden="true"><img src="assets/next-children-arrows.svg" width="100.042" height="22.6274" alt=""></span><button class="icon-button" type="button" data-prev aria-controls="${id}" aria-label="Назад"></button><button class="icon-button" type="button" data-next aria-controls="${id}" aria-label="Вперёд"></button></div>`;
const doctors = loadDoctors();
// Portraits keep the physician names and experience from the site's records.
const cards = ['sizonec', 'maslenok', 'barmashev', 'zyryanova'].map(id => {
  const doctor = doctors.find(d => d.id === id);
  assert.ok(doctor && doctor.publication.catalog, `Missing physician ${id}`);
  const photo = {sizonec:'sizonec',maslenok:'maslenok',barmashev:'patrushev',zyryanova:'doctor-four'}[id];
  return renderCard({...doctor, availabilityLabel:null, photo:{...doctor.photo,path:`assets/next-children-${photo}.png`}})
    .replace('class="button doctor-book"', `class="button doctor-book"${doctor.publication.bookable ? ` data-book="${esc(doctor.name)}"` : ''}`);
}).join('\n');
const html = nextServiceRoutes(fill(read('templates/children-figma.html'), {
  HEADER:routeChrome(common.HEADER), FOOTER:common.FOOTER, DIALOGS:routeChrome(common.DIALOGS),
  SERVICE_CONTROLS:controls('children-services-track','Направления лечения'),
  DOCTOR_CONTROLS:controls('children-doctors-track','Врачи'), DOCTOR_CARDS:cards,
}));
const output = new URL('dist/detyam-figma.html', root);
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output,'utf8'), html, 'Regenerate children page');
else fs.writeFileSync(output, html);
console.log('Children Figma page ' + (process.argv.includes('--check') ? 'verified.' : 'generated.'));
