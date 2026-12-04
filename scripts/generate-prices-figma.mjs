import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { nextComponents, fill } from './next-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

export function renderPricesFigma() {
  const source = read('dist/uslugi-i-ceny.html');
  const groups = [...source.matchAll(/<section class="prices-category" id="([^"]+)"[\s\S]*?<\/section>/g)].map(match => {
    const title = match[0].match(/<h2\b[^>]*>[\s\S]*?<span>(.*?)<\/span>/)[1];
    const rows = [...match[0].matchAll(/<div data-price-audience="([^"]+)"><dt><a\b[^>]*>(.*?)<\/a><\/dt><dd>(.*?)<\/dd><\/div>/g)];
    assert.ok(rows.length, `Empty group ${match[1]}`);
    return { id: match[1], title, rows };
  });
  assert.equal(groups.length, 16);
  assert.equal(groups.reduce((count, group) => count + group.rows.length, 0), 202);
  const components = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
  const route = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#contacts"', 'href="index-figma.html#contacts"').replaceAll('href="uslugi-i-ceny.html"', 'href="uslugi-i-ceny-figma.html"').replaceAll('href="lechenie-vo-sne.html"', 'href="lechenie-vo-sne-figma.html"');
  return fill(read('templates/prices-figma.html'), {
    HEADER: route(components.HEADER).replaceAll('href="#appointment"', 'href="#booking-dialog"'), FOOTER: route(components.FOOTER), DIALOGS: route(components.DIALOGS),
    CATEGORIES: groups.map(group => `<a href="#${group.id}" data-price-category="${group.id}" aria-controls="${group.id}">${group.title}<img src="assets/next-prices-active.svg" width="15" height="15" alt=""></a>`).join('\n'),
    GROUPS: groups.map(group => `<section class="next-prices-group" id="${group.id}" aria-labelledby="${group.id}-title"><h2 id="${group.id}-title" tabindex="-1">${group.title}</h2><dl>${group.rows.map(row => `<div data-price-audience="${row[1]}"><dt>${row[2]}</dt><dd>${row[3]}</dd></div>`).join('\n')}</dl></section>`).join('\n'),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'));
  const result = renderPricesFigma();
  const output = path.join(root, 'dist/uslugi-i-ceny-figma.html');
  if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output, 'utf8'), result);
  else fs.writeFileSync(output, result);
  console.log('Verified Metelitsa 2 pricing: 16 categories, 202 unchanged price rows.');
}
