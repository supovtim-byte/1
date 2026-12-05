import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { nextServiceRoutes } from './next-routes.mjs';
import { nextComponents, fill } from './next-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

// Short category names for the new price page only; legacy pricing data is unchanged.
const categoryTitles = {
  consultations: "Консультации и знакомство",
  hygiene: "Гигиена и профилактика",
  "root-canals": "Лечение каналов",
  restoration: "Восстановление и эстетика",
  surgery: "Удаление зубов и хирургия",
  implants: "Имплантация",
  "bone-grafting": "Костная пластика",
  dentures: "Съёмные и полные протезы",
  "child-orthodontics": "Детская ортодонтия",
  sedation: "Обезболивание, седация, наркоз"
};

// The legacy table links every row to the same old page. Route by its real category instead.
const categoryServices = {
  consultations:'service-konsultacii-i-diagnostika.html', diagnostics:'service-konsultacii-i-diagnostika.html',
  hygiene:'service-chistka-i-profilaktika.html', caries:'service-lechenie-postoyannyh-zubov.html',
  'milk-teeth':'lechenie-molochnyh-zubov.html', 'root-canals':'service-lechenie-postoyannyh-zubov.html',
  restoration:'service-estetika-zubov.html', gums:'service-lechenie-desen.html',
  surgery:'service-udalenie-zubov-i-hirurgiya.html', implants:'service-implantaciya-zubov.html',
  'bone-grafting':'service-implantaciya-zubov.html', crowns:'service-koronki-i-protezirovanie.html',
  dentures:'service-koronki-i-protezirovanie.html', 'child-orthodontics':'service-ispravlenie-prikusa.html',
  braces:'service-ispravlenie-prikusa.html', sedation:'lechenie-vo-sne.html'
};
export function priceServiceHref(group, title) {
  if (group !== 'offers') {
    assert.ok(categoryServices[group], `Missing price category route: ${group}`);
    return categoryServices[group];
  }
  if (/чистка/i.test(title)) return categoryServices.hygiene;
  if (/имплант/i.test(title)) return categoryServices.implants;
  if (/vector/i.test(title)) return categoryServices.gums;
  if (/отбеливан/i.test(title)) return categoryServices.restoration;
  if (/анестезия/i.test(title)) return categoryServices.sedation;
  assert.fail(`Missing offer route: ${title}`);
}

export function renderPricesFigma() {
  const source = read('dist/uslugi-i-ceny.html');
  const groups = [...source.matchAll(/<section class="prices-category" id="([^"]+)"[\s\S]*?<\/section>/g)].map(match => {
    const title = match[0].match(/<h2\b[^>]*>[\s\S]*?<span>(.*?)<\/span>/)[1];
    const rows = [...match[0].matchAll(/<div data-price-audience="([^"]+)"><dt><a\b[^>]*>(.*?)<\/a><\/dt><dd>(.*?)<\/dd><\/div>/g)];
    assert.ok(rows.length, `Empty group ${match[1]}`);
    return { id: match[1], title: categoryTitles[match[1]] ?? title, rows };
  });
  // Implant placement and bone augmentation are separate categories in the new price navigation.
  const implantGroup = groups.find(group => group.id === 'implants');
  const boneRows = implantGroup.rows.filter(row => /синус-лифтинг|наращивание костной ткани|костная пластика/i.test(row[2]));
  assert.ok(boneRows.length && boneRows.length < implantGroup.rows.length, 'Missing implant or bone graft prices');
  implantGroup.rows = implantGroup.rows.filter(row => !boneRows.includes(row));
  groups.splice(groups.indexOf(implantGroup) + 1, 0, { id: 'bone-grafting', title: categoryTitles['bone-grafting'], rows: boneRows });
  assert.equal(groups.length, 17);
  assert.equal(groups.reduce((count, group) => count + group.rows.length, 0), 202);
  const components = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
  const route = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#contacts"', 'href="index-figma.html#contacts"').replaceAll('href="uslugi-i-ceny.html"', 'href="uslugi-i-ceny-figma.html"').replaceAll('href="lechenie-vo-sne.html"', 'href="lechenie-vo-sne-figma.html"');
  return nextServiceRoutes(fill(read('templates/prices-figma.html'), {
    HEADER: route(components.HEADER).replaceAll('href="#appointment"', 'href="#booking-dialog"'), FOOTER: route(components.FOOTER), DIALOGS: route(components.DIALOGS),
    CATEGORIES: groups.map(group => `<a href="#${group.id}" data-price-category="${group.id}" aria-controls="${group.id}">${group.title}<img src="assets/next-prices-active.svg" width="15" height="15" alt=""></a>`).join('\n'),
    GROUPS: groups.map(group => `<section class="next-prices-group" id="${group.id}" aria-labelledby="${group.id}-title"><h2 id="${group.id}-title" tabindex="-1">${group.title}</h2><dl>${group.rows.map(row => `<div data-price-audience="${row[1]}"><dt><a class="next-price-service-link" href="${priceServiceHref(group.id, row[2])}">${row[2]}</a></dt><dd>${row[3]}</dd></div>`).join('\n')}</dl></section>`).join('\n'),
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'));
  const result = renderPricesFigma();
  const tablet = result.replace('<html lang="ru" class="metelitsa-next">', '<html lang="ru" class="metelitsa-next prices-tablet-preview">').replace('<title>Стоимость услуг — Метелица 2</title>', '<meta name="robots" content="noindex, nofollow">\n  <title>Стоимость услуг — планшетный вариант</title>').replace('</head>', '  <link rel="stylesheet" href="next-prices-tablet-preview.css?v=20261204-breakpoints">\n</head>');
  const outputs = { 'uslugi-i-ceny-figma.html': result, 'uslugi-i-ceny-tablet-preview.html': tablet };
  for (const [name, html] of Object.entries(outputs)) {
    const output = path.join(root, 'dist', name);
    if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output, 'utf8'), html);
    else fs.writeFileSync(output, html);
  }
  console.log('Verified Metelitsa 2 pricing: 17 categories, 202 unchanged price rows.');
}

