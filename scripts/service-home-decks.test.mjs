import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { serviceHomeDecks } from './service-home-decks.mjs';
const root = new URL('../', import.meta.url);
const data = JSON.parse(fs.readFileSync(new URL('data/services.json', root), 'utf8'));
const paths = [...new Set([...data.services.map(s => s.slug), 'service-lechenie-molochnyh-zubov.html', 'sedatsiya-i-narkoz.html', 'service-sedaciya-i-lechenie-vo-sne.html'])];
test('every service and alias shares the homepage decks without rating badges', () => {
 const expected = serviceHomeDecks();
 for (const file of paths) {
  const html = fs.readFileSync(new URL('dist/' + file, root), 'utf8');
  for (const id of ['doctors','reviews']) {
   const actual = html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`))?.[0];
   assert.equal(actual, expected[id], `${file}: ${id} must use the common section`);
   assert.doesNotMatch(actual, /clinic-rating|home-review-ratings/);
  }
  assert.match(html, /service-decks.css/);assert.match(html, /review-card-layout.js/);
 }
});
test('existing treatment screenshots remain separate from the shared text reviews', () => {
 const html=fs.readFileSync(new URL('dist/lechenie-vo-sne.html',root),'utf8');
 assert.match(html,/id="service-stories"/);assert.match(html,/data-calm-review/);
});
