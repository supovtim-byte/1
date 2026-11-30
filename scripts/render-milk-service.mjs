import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { loadDoctors, renderCard, readImportedReviews, renderImportedReview, escapeHtml, updateRelatedCards } from './generate-doctors.mjs';
const root = path.resolve(import.meta.dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/services.json'), 'utf8'));
const service = data.services.find(item => item.layout === 'milk');
const doctors = loadDoctors();
const cards = service.doctorIds.map(id => {
  const doctor = doctors.find(item => item.id === id);
  assert.ok(doctor?.publication.catalog, `Unknown service doctor: ${id}`);
  return renderCard(doctor);
});
const snapshot = path.join(root, 'dist/reviews.json');
const imported = readImportedReviews(fs.existsSync(snapshot) ? JSON.parse(fs.readFileSync(snapshot, 'utf8')) : null);
const reviews = (imported.get('clinic') ?? []).filter(card => /реб[её]н|молочн|детск/i.test(card.text || card.excerpt)).slice(0, 8);
const values = {
  TITLE: escapeHtml(service.title), LEAD: escapeHtml(service.description),
  DOCTORS: cards.join('\n'),
  REVIEWS: reviews.length ? reviews.map(renderImportedReview).join('\n') : '<p>Отзывы о клинике можно прочитать <a class="text-link" href="reviews.html">на странице отзывов</a>.</p>',
};
const template = fs.readFileSync(path.join(root, 'templates/milk-service.html'), 'utf8');
process.stdout.write(updateRelatedCards(template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
  assert.ok(Object.hasOwn(values, key), `Unknown milk template key: ${key}`);
  return values[key];
}), doctors));
