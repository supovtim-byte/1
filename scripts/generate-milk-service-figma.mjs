import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { selectedPrices } from './generate-services-figma.mjs';
import { escapeHtml as esc } from './generate-doctors.mjs';
import { fill } from './next-components.mjs';
import { serviceDoctorDeck } from './next-service-content.mjs';
import { renderNextServicePage, servicePriceRows, servicePriceFrom } from './next-service-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
// Keep the existing, reviewed treatment descriptions and prices in one source.
// The two restoration labels in Figma are examples; publish the actual procedures.
const noOrphans = text => text.replace(/(^|[\s>])(в|во|и|а|с|со|к|у|о|об|от|до|на|не|по|за|из) /gim, '$1$2\u00a0').replace(/(\d) (?=\d{3}|₽)/g, '$1\u00a0');
export function renderMilkServiceFigma() {
  let prices = [...read('templates/milk-service.html').matchAll(/<details data-smooth-disclosure name="treatment-prices" id="milk-[^"]+">[\s\S]*?<\/details>/g)].map(([html]) => noOrphans(html
    .replace(/<img src="assets\/price-[^"]+-chevron.svg" width="22" height="13" alt="">/g, '<img class="service-price-desktop-chevron" src="assets/price-pulpitis-chevron.svg" width="22" height="13" alt=""><img class="service-price-mobile-chevron" src="assets/next-service-price-chevron.svg" width="14" height="9" alt="">')
    .replace(/<dd>([\d ]+?)\s*([–—-])\s*([\d ]+?₽)<\/dd>/g, (_, from, dash, to) => `<dd><span class="price-range"><span class="price-range-bound">${from.trim()} ${dash}</span> <span class="price-range-bound">${to.trim()}</span></span></dd>`)
    .replace(/(<a class="text-link treatment-price-book"[^>]*>)([^<]+)(<\/a>)/g, '$1<span class="service-book-desktop-label">$2</span><span class="service-book-mobile-label">записаться</span>$3')
  )).join('\n');
  assert.equal((prices.match(/<details /g) ?? []).length, 4, 'Preserve all four actual treatment groups');
  const service = JSON.parse(read('data/services.json')).services.find(s=>s.id==='children');
  const rows = selectedPrices(service)[0].rows;
  const groups = {'milk-caries':[0,1,2], 'milk-pulpitis':[5,6,7,8,9], 'milk-restoration':[3,4], 'milk-crowns':[10,11,12]};
  const dl = indices => servicePriceRows(indices.map(i=>rows[i])).replace('<dl class="service-static-rows">', '<dl>');
  prices = prices.replace(/<details[^>]+id="(milk-[^"]+)"[\s\S]*?<\/details>/g, (html,id)=>html.replace(/<dl>[\s\S]*?<\/dl>/,dl(groups[id])).replace(/(<span class="treatment-price">)[\s\S]*?(<\/span>)/, (_,start,end)=>start+noOrphans(servicePriceFrom(groups[id].map(i=>rows[i])))+end));
  prices += `<details data-smooth-disclosure name="treatment-prices" id="milk-silvering"><summary><span>Серебрение молочных зубов</span><span class="treatment-price">от ${noOrphans(esc(rows[13].price))}</span><span class="treatment-price-chevron" aria-hidden="true"><img class="service-price-desktop-chevron" src="assets/price-pulpitis-chevron.svg" width="22" height="13" alt=""><img class="service-price-mobile-chevron" src="assets/next-service-price-chevron.svg" width="14" height="9" alt=""></span></summary><div class="treatment-price-body">${dl([13])}</div></details>`;

  const sections = fill(read('templates/milk-service-figma.html'), {
    DOCTORS: serviceDoctorDeck('children'),
    REVIEWS: '',
    PRICES: prices,
  }).replace(/[ \t]+$/gm, '');
  const result = renderNextServicePage({title:'Лечение молочных зубов',titleHtml:'Лечение<br>молочных&nbsp;зубов',description:'Лечение молочных зубов в стоматологии Метелица в Санкт-Петербурге. Бережный подход к детям, направления и цены, врачи и отзывы.',hero:{src:'assets/about-1.jpg',width:1536,height:1024,alt:'Ребёнок в стоматологическом кресле в Метелице'}},sections);
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result));
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'));
  const result = renderMilkServiceFigma();
  const target = path.join(root, 'dist/lechenie-molochnyh-zubov-figma.html');
  if (process.argv.includes('--check')) assert.equal(fs.readFileSync(target, 'utf8'), result, 'Regenerate service: npm run build');
  else fs.writeFileSync(target, result);
  console.log(`${process.argv.includes('--check') ? 'Verified' : 'Generated'} Metelitsa 2 milk teeth page.`);
}
