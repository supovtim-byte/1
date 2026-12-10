import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { escapeHtml as esc } from './generate-doctors.mjs';

const root = path.resolve(import.meta.dirname, '..');
const template = name => fs.readFileSync(path.join(root, 'templates/next', `${name}.html`), 'utf8').trim();
export const fill = (text, values) => text.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
  assert.ok(Object.hasOwn(values, key), `Unknown component slot ${key}`);
  return values[key];
});
export const renderBookingForm = prefix => fill(template('booking-form'), { PREFIX: prefix });

// The snapshot carries changing totals only; source names and URLs live in config.
export function mergeRatingSnapshot(sources, snapshot) {
  assert.equal(snapshot.version, 1, 'Unknown ratings snapshot version');
  const totals = new Map(snapshot.sources.map(entry => {
    assert.ok(Number.isFinite(entry.rating) && entry.rating >= 0 && entry.rating <= 5, 'Invalid rating');
    assert.ok(Number.isInteger(entry.reviewCount) && entry.reviewCount >= 0 && entry.reviewCount <= 10000000, 'Invalid review count');
    assert.match(entry.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(entry.checkedAt).toISOString().slice(0, 10), entry.checkedAt, 'Invalid rating date');
    return [entry.id, {rating:entry.rating, reviewCount:entry.reviewCount, checkedAt:entry.checkedAt}];
  }));
  return sources.map(source => {
    const current = totals.get(source.id);
    return current && current.checkedAt >= source.checkedAt ? {...source, ...current} : source;
  });
}

const countWord = n => n % 10 === 1 && n % 100 !== 11 ? 'отзыв' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'отзыва' : 'отзывов';
export const reviewCountLabel = n => `${n} ${countWord(n)}`;

export function renderSourceRatings(sources) {
  return `<ul class="clinic-ratings-grid home-review-ratings" id="clinic-ratings" aria-label="Рейтинги клиники">${['yandex', '2gis'].map(id => {
    const source = sources.find(s => s.id === id);
    assert.ok(source && Number.isFinite(source.rating) && Number.isInteger(source.reviewCount), `Missing rating ${id}`);
    const score = source.rating.toFixed(1);
    return `<li><a class="clinic-rating-card" href="${esc(source.url)}" target="_blank" rel="noopener" data-rating-source="${id}"><span class="clinic-rating-logo"><img src="assets/${id === 'yandex' ? 'Яндекс' : '2 гис'}.jpg" width="38" height="38" alt="${esc(source.name)}" loading="lazy"></span><span class="home-rating-star" role="img" aria-label="Рейтинг ${score} из 5" data-rating="${score}"></span><span class="home-rating-score" aria-hidden="true">${score}</span><span class="clinic-rating-count">${reviewCountLabel(source.reviewCount)}</span></a></li>`;
  }).join('')}</ul>`;
}

export function nextComponents(media, {legacy = false} = {}) {
  // Temporarily hide the About link only in the Metelitsa 2 menus.
  const menu = html => legacy ? html : html.replace('<a href="#about">О клинике</a>', '<a href="about-figma.html">О клинике</a>');
  assert.equal(media.appointment.stacks.length, 3, 'Appointment gallery needs three stacks');
  const gallery = media.appointment;
  for (const stack of gallery.stacks) for (const image of [stack, ...stack.alternatives]) {
    assert.ok(typeof image.image === 'string' && image.image.startsWith('assets/') && !image.image.includes('..'));
    assert.ok(fs.existsSync(path.join(root, 'dist', image.image)), `Missing gallery image ${image.image}`);
  }
  assert.ok(gallery.sequence.every(i => Number.isInteger(i) && i >= 0 && i < 3));
  assert.ok(Number.isFinite(gallery.intervalMs) && gallery.intervalMs >= 1000);
  return {
    HEADER: legacy ? template('header') : template('header').replace('<a href="#about">О клинике</a>', '<a href="contacts.html">Контакты</a><a href="about-figma.html">О клинике</a>'), FOOTER: legacy ? template('footer') : template('footer').replace('<a href="https://yandex.ru/maps/org/metelitsa/1132881772/reviews/">Оценить качество услуг</a>', '<a href="#quality-dialog" data-quality-open aria-haspopup="dialog">Оценить качество услуг</a>'),
    APPOINTMENT: fill(template('appointment'), { FORM: renderBookingForm('appointment'), INTERVAL: gallery.intervalMs, SEQUENCE: gallery.sequence.join(','), PHOTOS: gallery.stacks.map(stack => `<div class="appointment-stack"><img class="appointment-photo" src="${esc(stack.image)}" alt="${esc(stack.alt)}" width="427" height="780" loading="lazy"><template data-gallery-alternatives>${stack.alternatives.map(image => `<img src="${esc(image.image)}" alt="${esc(image.alt)}" width="427" height="780">`).join('')}</template></div>`).join('') }),
    DIALOGS: menu(fill(template('dialogs'), { BOOKING_FORM: renderBookingForm('booking') })) + (legacy ? '' : '\n' + template('quality-dialog')),
  };
}
