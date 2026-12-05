import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderPricesFigma } from './generate-prices-figma.mjs';

const source = fs.readFileSync(new URL('../dist/uslugi-i-ceny.html', import.meta.url), 'utf8');
const rendered = renderPricesFigma();

test('all 202 prices, titles and age assignments remain identical', () => {
  const original = [...source.matchAll(/<div data-price-audience="([^"]+)"><dt><a\b[^>]*>(.*?)<\/a><\/dt><dd>(.*?)<\/dd><\/div>/g)].map(match => match.slice(1));
  const actual = [...rendered.matchAll(/<div data-price-audience="([^"]+)"><dt>(.*?)<\/dt><dd>(.*?)<\/dd><\/div>/g)].map(match => match.slice(1));
  assert.equal(original.length, 202);
  assert.deepEqual(actual.map(row => [row[0], row[1].replace(/<a\b[^>]*>([\s\S]*?)<\/a>/g, '$1'), row[2]]), original);
});

test('17 categories have valid heading and navigation targets', () => {
  const categories = [...rendered.matchAll(/data-price-category="([^"]+)"/g)].map(match => match[1]);
  assert.equal(categories.length, 17);
  assert.equal(new Set(categories).size, 17);
  for (const category of categories) {
    assert.ok(rendered.includes(`id="${category}"`));
    assert.ok(rendered.includes(`id="${category}-title"`));
  }
});

test('page uses shared Metelitsa 2 chrome and local assets', () => {
  assert.ok(rendered.includes('class="metelitsa-next"'));
  assert.ok(rendered.includes('href="index-figma.html"'));
  assert.ok(!rendered.includes('href="#about"'));
  assert.ok(!rendered.includes('www.figma.com/api/mcp/asset'));
  for (const asset of ['active', 'search', 'divider']) {
    assert.ok(fs.statSync(new URL(`../dist/assets/next-prices-${asset}.svg`, import.meta.url)).size > 0);
  }
});

test('shortened category names are consistent in navigation and headings', () => {
  const expected = {
    "consultations": "Консультации и знакомство",
    "hygiene": "Гигиена и профилактика",
    "root-canals": "Лечение каналов",
    "restoration": "Восстановление и эстетика",
    "surgery": "Удаление зубов и хирургия",
    "implants": "Имплантация",
    "bone-grafting": "Костная пластика",
    "dentures": "Съёмные и полные протезы",
    "child-orthodontics": "Детская ортодонтия",
    "sedation": "Обезболивание, седация, наркоз"
  };
  for (const [id, title] of Object.entries(expected)) {
    assert.ok(rendered.includes(`aria-controls="${id}">${title}<img`));
    assert.ok(rendered.includes(`id="${id}-title" tabindex="-1">${title}</h2>`));
  }
  assert.ok(rendered.includes('tabindex="-1">Лечение кариеса</h2>'));
});

test('implant placement and bone grafting are separate consecutive categories', () => {
  const group = id => rendered.match(new RegExp('<section class="next-prices-group" id="' + id + '"[\\s\\S]*?</section>'))[0];
  const implants = group('implants'), bone = group('bone-grafting');
  assert.equal([...implants.matchAll(/data-price-audience=/g)].length, 7);
  assert.equal([...bone.matchAll(/data-price-audience=/g)].length, 6);
  assert.doesNotMatch(implants, /синус-лифтинг|наращивание костной ткани|костная пластика/i);
  assert.match(bone, /синус-лифтинг/i);
  assert.match(bone, /наращивание костной ткани/i);
  assert.ok(rendered.includes(implants + '\n' + bone));
});


test('all price items link to corresponding Metelitsa 2 services', () => {
  const links = [...rendered.matchAll(/class="next-price-service-link" href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(links.length, 202);
  assert.ok(links.every(href=>href.endsWith('-figma.html')));
  const consultations=rendered.match(/<section class="next-prices-group" id="consultations"[\s\S]*?<\/section>/)[0];
  assert.match(consultations,/href="service-konsultacii-i-diagnostika-figma.html">Консультация стоматолога для взрослого/);
  const bone=rendered.match(/<section class="next-prices-group" id="bone-grafting"[\s\S]*?<\/section>/)[0];
  assert.match(bone,/href="service-implantaciya-zubov-figma.html"/);
});
