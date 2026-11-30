import fs from 'node:fs';
import { applyServiceHomeDecks } from './service-home-decks.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { loadDoctors, escapeHtml, updateRelatedCards } from './generate-doctors.mjs';
const root = path.resolve(import.meta.dirname, '..');
import { renderHomeNew } from './generate-home-new.mjs';
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/services.json'), 'utf8'));
const service = data.services.find(item => item.layout === 'milk');
const doctors = loadDoctors();
// Use the same assembled source as index-new.html, even before it is written
// by the last build step. This preserves its cards, ordering and full review text.
const homepage = renderHomeNew();
function homeCards(sectionId, cardClass) {
  const section = homepage.match(new RegExp(`<section\\b[^>]*\\bid="${sectionId}"[^>]*>[\\s\\S]*?<\\/section>`))?.[0];
  assert.ok(section, `Missing new-homepage section: ${sectionId}`);
  return [...section.matchAll(new RegExp(`<article\\b[^>]*class="[^"]*\\b${cardClass}\\b[^"]*"[\\s\\S]*?<\\/article>`, 'g'))].map(match => match[0]).join('\n');
}
const doctorCards = homeCards('doctors', 'doctor-card');
const reviewCards = homeCards('reviews', 'review-card');
assert.ok(doctorCards, 'New homepage doctor cards are missing');
const values = {
  TITLE: escapeHtml(service.title), LEAD: escapeHtml(service.description),
  APPOINTMENT: homepage.match(/<section\b[^>]*\bid="appointment"[^>]*>[\s\S]*?<\/section>/)[0],
  DOCTORS: updateRelatedCards(doctorCards, doctors),
  REVIEWS: reviewCards ? reviewCards : '<p>Отзывы о клинике можно прочитать <a class="text-link" href="reviews.html">на странице отзывов</a>.</p>',
};
const template = fs.readFileSync(path.join(root, 'templates/milk-service.html'), 'utf8');
if (process.argv.includes('--shared')) {
  process.stdout.write(JSON.stringify(values));
} else process.stdout.write(applyServiceHomeDecks(updateRelatedCards(template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
  assert.ok(Object.hasOwn(values, key), `Unknown milk template key: ${key}`);
  return values[key];
}), doctors)));
