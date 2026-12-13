import fs from 'node:fs';
import assert from 'node:assert/strict';
import { escapeHtml as esc } from './generate-doctors.mjs';
import { fill, nextComponents } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
const diagnostics = 'service-konsultacii-i-diagnostika-figma.html';
const technologies = [
  ['microscope', 'Лечение под микроскопом', 'about-imgImage110170.png', 'service-lechenie-postoyannyh-zubov-figma.html', 'Под увеличением врач может рассмотреть мелкие детали зуба и корневых каналов.'],
  ['xray', 'Рентгенодиагностика', 'about-imgImage110198.png', diagnostics, 'Делаем снимки в клинике, чтобы оценить состояние зубов и спланировать лечение.'],
  ['tomography', 'Томография', 'about-imgImage110198.png', diagnostics, 'КТ даёт объёмный снимок зубов и челюстей, который помогает врачу спланировать лечение.'],
  ['scanning', 'Внутриротовое сканирование', 'about-imgImage110199.png', diagnostics, 'Сканер создаёт цифровую 3D-модель зубов. Врач использует её, чтобы спланировать лечение или восстановление зубов.'],
  ['vector', 'Ультразвуковая система Vector', 'about-imgImage110201.webp', 'service-lechenie-desen-figma.html', 'При лечении дёсен используем Vector для удаления отложений с поверхности корней.'],
  ['air-polishing', 'Порошкоструйная гигиена', 'Гигиена.jpg', 'service-chistka-i-profilaktika-figma.html', 'Струя воды, воздуха и специального порошка помогает убрать мягкий налёт с поверхности зубов.'],
  ['anesthesia', 'Анестезиология', 'calm-sleep-619.png', 'lechenie-vo-sne-figma.html', 'При лечении во сне анестезиолог подбирает анестезию и наблюдает за состоянием пациента.'],
  ['laser', 'Лазерная терапия', 'Кресло стоматологическое.jpg', '#booking-dialog', 'На консультации врач объяснит, в каких случаях может применяться лазерная терапия.'],
];
const current = index => index === 0 ? ' is-current' : '';
const technologyOptions = technologies.map(([id, title, photo, href], index) => {
  const booking = href === '#booking-dialog' ? ' data-book' : '';
  return `          <li><a class="service-option${current(index)}" href="${href}" data-service="${id}"${booking}>
            <img class="service-card-photo" src="assets/${esc(photo)}" alt="" loading="lazy">
            <span>${esc(title)}</span>
            <img class="service-arrow" src="assets/service-arrow.svg" width="16" height="16" alt="">
          </a></li>`;
}).join('\n');
const technologyPreviews = technologies.map(([id, , photo, , description], index) => `        <div class="clinic-tech-preview${current(index)}" data-service-image="${id}">
          <img class="cover" src="assets/${esc(photo)}" alt="" loading="lazy">
          <p class="clinic-detail">${esc(description)}</p>
        </div>`).join('\n');
const routeChrome = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
const html = nextServiceRoutes(fill(read('templates/about-figma.html'), {
  TECHNOLOGY_OPTIONS:technologyOptions, TECHNOLOGY_PREVIEWS:technologyPreviews,
  HEADER:routeChrome(common.HEADER), FOOTER:common.FOOTER, DIALOGS:routeChrome(common.DIALOGS),
}));
if (process.argv.includes('--check')) assert.equal(read('dist/about-figma.html'), html, 'Regenerate about page');
else fs.writeFileSync(new URL('dist/about-figma.html', root), html);
console.log('About Figma page ' + (process.argv.includes('--check') ? 'verified.' : 'generated.'));

// Keep the new destination in previously generated Metelitsa 2 menus.
for (const file of fs.readdirSync(new URL('dist/', root)).filter(f => f.endsWith('-figma.html'))) {
 const target = 'dist/' + file;
 const previous = read(target);
 const updated = previous.replace(/(<nav\b[^>]*class="(?:more-links|mobile-menu-links)"[^>]*>)([\s\S]*?)(<\/nav>)/g, (_, open, links, close) => open + (links.includes('about-figma.html') ? links : links.replace(/<a href="[^"]*">О клинике<\/a>/g, '') + '<a href="about-figma.html">О клинике</a>') + close);
 if (process.argv.includes('--check')) assert.equal(previous, updated, 'Update About menu in ' + file);
 else if (previous !== updated) fs.writeFileSync(new URL(target, root), updated);
}
