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
  assert.deepEqual(actual, original);
});

test('16 categories have valid heading and navigation targets', () => {
  const categories = [...rendered.matchAll(/data-price-category="([^"]+)"/g)].map(match => match[1]);
  assert.equal(categories.length, 16);
  assert.equal(new Set(categories).size, 16);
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
