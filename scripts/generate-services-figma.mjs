import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { escapeHtml as esc } from './generate-doctors.mjs';
import { servicePage } from './next-routes.mjs';
import { homeServiceImage } from './next-service-images.mjs';
import { serviceDoctorDeck } from './next-service-content.mjs';
import { renderNextServicePage, serviceSection, servicePrices, servicePriceFrom, serviceImage, noOrphans } from './next-service-components.mjs';
const root = path.resolve(import.meta.dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const data = JSON.parse(read('data/services.json'));
const serviceCopy = JSON.parse(read('data/metelitsa-2-service-copy.json'));
const priceSections = JSON.parse(read('data/metelitsa-2-service-prices.json'));
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
export function priceGroups() {
  return new Map([...read('dist/uslugi-i-ceny.html').matchAll(/<section class="prices-category" id="([^"]+)"[\s\S]*?<\/section>/g)].map(m => [m[1], [...m[0].matchAll(/<dt><a[^>]*>(.*?)<\/a><\/dt><dd>(.*?)<\/dd>/g)].map(r => ({label:plain(r[1]), price:plain(r[2])}))]));
}
export function selectedPrices(s) {
  const groups = priceGroups();
  return (priceSections[s.id] || s.priceSections).map(section => {
    assert.ok(groups.has(section.group), `Missing prices ${section.group}`);
    const sources = [section, ...(section.additionalSources || [])];
    const rows = sources.flatMap(source => {
      assert.ok(groups.has(source.group), `Missing prices ${source.group}`);
      const sourceRows = groups.get(source.group);
      for (const index of source.rows || []) assert.ok(sourceRows[index], `Missing price row ${source.group}:${index}`);
      return sourceRows.filter((_, n) => (!source.rows || source.rows.includes(n)) && !source.exclude?.includes(n));
    });
    assert.ok(rows.length, `Empty price section ${s.id}`);
    const mainRows = section.fromRows ? groups.get(section.group).filter((row,n)=>section.fromRows.includes(n) && rows.includes(row)) : rows;
    return {title:section.title || data.priceLabels[section.group], description:section.description, rows, fromPrice:servicePriceFrom(mainRows.length ? mainRows : rows), id:`price-group-${section.id || section.group}`};
  });
}
const paragraphs = list => list.map(p => `<p>${noOrphans(esc(p))}</p>`).join('');
function renderAdaptation(s) {
  const doctors = serviceDoctorDeck(s.id).replace('Стоматологи направления', 'Детские стоматологи');
  const sections = read('templates/adaptation-figma.html').trim().replace('{{DOCTORS}}', () => doctors);
  return renderNextServicePage({
    title: 'Адаптационный приём',
    pageTitle: 'Адаптационный приём детского стоматолога в СПб — Метелица',
    description: 'Если ребёнок боится стоматолога, начните со знакомства. Адаптационный приём в стоматологии «Метелица» в Санкт-Петербурге: знакомство с врачом, осмотр и постепенная подготовка к лечению зубов.',
    lead: 'Помогаем детям, которые боятся лечить зубы или впервые идут к стоматологу, познакомиться с врачом и постепенно подготовиться к лечению.',
    bookLabel: 'записать ребёнка', priceLabel: 'Стоимость',
    hero: {src:'assets/next-adaptation-about-2.jpg',width:1219,height:1280,alt:'Мальчик и девочка с зубной щёткой'}
  }, sections);
}

export function renderServiceFigma(s) {
  if (s.id === 'adaptation') return renderAdaptation(s);
  const copy = serviceCopy[s.id];
  assert.ok(copy?.about && copy.indications?.length, `Missing service copy ${s.id}`);
  const steps = copy.steps ?? s.steps?.map(([,text])=>text) ?? [];
  const groups = selectedPrices(s);
  let priceIndex = 0;
  const priceBody = groups.length === 1 ? `<div id="${groups[0].id}">${servicePrices(groups)}</div>` : servicePrices(groups).replace(/<(details data-smooth-disclosure|section class="service-open-price")/g, (_, tag)=>`<${tag} id="${groups[priceIndex++].id}"`);
  const sections = [
    serviceSection({id:'treatment-about',title:'О направлении',body:`<div class="service-prose">${copy.aboutImages?.length ? `<div class="service-about-gallery">${copy.aboutImages.map(image=>serviceImage(image)).join('')}</div>` : ''}${paragraphs(copy.about.split('\n\n'))}</div>`}),
    serviceSection({id:'treatment-indications',title:'Когда стоит обратиться',body:`<ul class="service-signs">${copy.indications.map(text=>`<li>${noOrphans(esc(text))}</li>`).join('')}</ul>`}),
    copy.comparison ? serviceSection({id:'restoration-options',title:copy.comparison.title,body:`<div class="service-prose">${copy.comparison.items.map(item=>`<p><strong>${noOrphans(esc(item.title))}.</strong> ${noOrphans(esc(item.text))}</p>`).join('')}<p>${noOrphans(esc(copy.comparison.note))}</p></div>`}) : '',
    groups.length ? serviceSection({id:'prices',title:'Направления и цены',body:priceBody}) : '',
    steps.length ? serviceSection({id:'steps',title:'Как проходит приём',body:`<ol class="service-steps">${steps.map(text=>`<li>${noOrphans(esc(text))}</li>`).join('')}</ol>`}) : '',
    s.faq?.length ? serviceSection({id:'faq',title:'Вопросы и ответы',body:`<div class="service-disclosures">${s.faq.map(([q,a])=>`<details data-smooth-disclosure name="service-faq"><summary><span>${noOrphans(esc(q))}</span><span class="service-disclosure-arrow" aria-hidden="true"></span></summary><div class="service-disclosure-copy">${paragraphs([a])}</div></details>`).join('')}</div>`}) : '',
    serviceDoctorDeck(s.id),
  ].join('\n');
  return renderNextServicePage({title:s.title,description:s.description,lead:s.description,hero:{src:homeServiceImage(s.slug) || `assets/${s.heroImage}`,alt:homeServiceImage(s.slug) ? s.title : s.heroAlt}}, sections);
}
export function generateServicesFigma({check=false}={}) {
  for (const s of data.services.filter(s=>!['children','comfort'].includes(s.id))) {
    const file = path.join(root, 'dist', servicePage(s));
    const html = renderServiceFigma(s);
    if (check) assert.equal(fs.readFileSync(file, 'utf8'), html, `Regenerate ${file}`);
    else fs.writeFileSync(file, html);
    if (s.id === 'hygiene') {
      const previewFile = path.join(root, 'dist/service-chistka-i-profilaktika-preview-figma.html');
      const preview = html.replace('</head>', '  <meta name="robots" content="noindex">\n  <link rel="stylesheet" href="hygiene-preview.css">\n</head>');
      if (check) assert.equal(fs.readFileSync(previewFile, 'utf8'), preview, 'Regenerate hygiene preview');
      else fs.writeFileSync(previewFile, preview);
    }
  }
  console.log(`${check?'Verified':'Generated'} 10 additional Metelitsa 2 services.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) generateServicesFigma({check:process.argv.includes('--check')});
