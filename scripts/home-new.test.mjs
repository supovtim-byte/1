import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderHomeNew } from './generate-home-new.mjs';

const source = fs.readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const output = renderHomeNew(source);
const section = (html, id) => html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`))?.[0];

test('the separate homepage preserves source sections, doctor links and FAQ content', () => {
  for (const id of ['top', 'about', 'services', 'doctors', 'reviews', 'faq', 'contacts', 'appointment']) {
    assert.ok(section(output, id), `Missing ${id}`);
  }
  for (const id of ['services', 'faq']) {
    assert.equal(section(output, id), section(source, id), `Source content changed in ${id}`);
  }
  const doctorCards = html => [...section(html, 'doctors').matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m => m[0]);
  assert.deepEqual(doctorCards(output), doctorCards(source).map(card => card.replace(/\s*<p>Приём временно недоступен<\/p>/g, '')));
  assert.doesNotMatch(section(output, 'doctors'), /Приём временно недоступен/);
  assert.ok(output.indexOf('id="services"') < output.indexOf('id="doctors"'));
  assert.ok(output.indexOf('id="about"') < output.indexOf('id="services"'));
  assert.match(section(output, 'about'), /Забота не зависит от возраста/);
  assert.doesNotMatch(section(output, 'about'), /2008/);
  assert.match(section(output, 'about'), /85%[\s\S]*3 место/);
  assert.match(section(output, 'contacts'), /Обуховской Обороны, 271 Ж/);
  assert.equal(fs.readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8'), source);
});

test('source updates reach the new page on the next build', () => {
  const changed = source.replace('Что взять на первый приём ребёнка?', 'Обновлённый вопрос клиники');
  assert.match(renderHomeNew(changed), /Обновлённый вопрос клиники/);
});

test('published review snapshots carry real content and full-text popup data', () => {
  const card = '<article class="review-card review-card--imported"><h3>Автор из снимка</h3><p>Фрагмент из снимка</p><div class="review-meta"><time datetime="2026-11-30">30 ноября 2026</time><a href="https://example.com/review">Источник</a></div><template data-review-text>Полный текст из снимка</template></article>';
  const withReview = source.replace(/(<!-- imported-reviews:start -->)[\s\S]*?(<!-- imported-reviews:end -->)/, `$1${card}$2`);
  const result = renderHomeNew(withReview);
  for (const text of ['Автор из снимка', 'Полный текст из снимка']) assert.ok(result.includes(text));
  const reviewCard = result.match(/<article class="review-card[^>]*>[\s\S]*?<\/article>/)[0];
  assert.match(reviewCard, /<p><span class="home-review-text">Полный текст из снимка<\/span><\/p>/);
  assert.match(reviewCard, /<time datetime="2026-11-30">/);
  assert.doesNotMatch(reviewCard, /<a\b|href=|Фрагмент из снимка/);
  assert.match(result, /class="home-review-photo"/);
  assert.doesNotMatch(result, /class="home-reviews-empty"/);
  const withoutReviews = source.replace(/(<!-- imported-reviews:start -->)[\s\S]*?(<!-- imported-reviews:end -->)/, '$1$2');
  assert.match(renderHomeNew(withoutReviews), /class="home-reviews-empty"/);
});

test('design assets, real rating values and shared booking remain connected', () => {
  assert.equal(section(output, 'top'), section(source, 'top').replace(/\s*<video class="legacy-hero-video[\s\S]*?<\/video>/, '')); // Preserve the intermediate draft's static hero.
  assert.match(output, /class="cover appointment-photo" src="assets\/visit.jpg"/);
  assert.ok(output.includes('id="mobile-navigation"') && output.includes('id="appointment-form"') && output.includes('id="appointment-dialog"'));
  const ratings = [...section(source, 'clinic-ratings').matchAll(/<li><a[\s\S]*?<\/a><\/li>/g)]
    .map(m => m[0]).filter(card => /data-rating-source="(?:yandex|otzovik)"/.test(card));
  assert.equal(ratings.length, 2);
  for (const card of ratings) {
    const value = card.match(/aria-label="Рейтинг ([\d.]+) из 5"/)[1];
    assert.ok(output.includes(`class="home-rating-score" aria-hidden="true">${value}</span>`));
    assert.ok(output.includes(card.match(/<span class="clinic-rating-count">[\s\S]*?<\/span>/)[0]));
  }
  assert.match(section(output, 'reviews'), /Отзывы пациентов[\s\S]*id="clinic-ratings"/);
  assert.equal((section(output, 'reviews').match(/class="clinic-rating-card"/g) ?? []).length, 2);
  assert.doesNotMatch(output, /id="clinic-ratings-title"|Независимый рейтинг/);
  assert.doesNotMatch(output, /figma\.com\/api\/mcp\/asset/);
});

test('the care strip leaves three photographs between the statistic cards', () => {
  const cards = [...section(output, 'about').matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map(m => m[0]);
  const statistics = cards.map((card, index) => card.includes('<figcaption>') ? index : -1).filter(index => index >= 0);
  assert.equal(statistics.length, 2);
  assert.equal(statistics[0], 2);
  assert.equal(statistics[1] - statistics[0] - 1, 3);
  assert.equal(cards.length - statistics[1] - 1, 2);
});
