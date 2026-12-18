import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { loadDoctors, renderCard, readImportedReviews, escapeHtml as esc } from './next-doctors.mjs';
import { renderSourceRatings, mergeRatingSnapshot, reviewCountLabel, fill } from './next-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const controls = name => `<div class="carousel-controls" aria-label="Прокрутка ${name}"><button class="icon-button" type="button" data-prev aria-label="Назад"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button><button class="icon-button" type="button" data-next aria-label="Вперёд"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button></div>`;

const sameReview = (card, key) => card.author === key.author && card.date === key.date;
function selectHomeReviews(cards, content) {
  if (Array.isArray(content.curatedReviews)) return content.curatedReviews;
  const priority = content.reviewPriority.map(key => cards.find(card => sameReview(card, key))).filter(Boolean);
  const recent = cards.filter(card => !priority.includes(card));
  return [...priority, ...recent].slice(0, 12).filter(card => !content.reviewExcluded.some(key => sameReview(card, key)));
}

export function homeAppointment(media, common) {
  const tabletPhoto = media.appointment.tablet;
  assert.ok(fs.statSync(path.join(root, 'dist', tabletPhoto.image)).size > 0, 'Missing tablet appointment photo');
  return common.APPOINTMENT.replace('</section>', `<div class="home-appointment-tablet"><img src="${esc(tabletPhoto.image)}" width="${tabletPhoto.width}" height="${tabletPhoto.height}" alt="${esc(tabletPhoto.alt)}" loading="lazy"></div></section>`);
}

export function sharedSections(media, common, { children = false } = {}) {
  const content = json('data/metelitsa-2-shared-reviews.json');
  const configuredRatings = json('data/clinic-ratings.json').sources;
  const ratings = fs.existsSync(path.join(root, 'dist/clinic-ratings.json')) ? mergeRatingSnapshot(configuredRatings, json('dist/clinic-ratings.json')) : configuredRatings;
  const yandex = ratings.find(r => r.id === 'yandex');
  const imported = readImportedReviews(fs.existsSync(path.join(root, 'dist/reviews.json')) ? json('dist/reviews.json') : null);
  const reviews = selectHomeReviews(imported.get('clinic') ?? [], content);
  const date = new Intl.DateTimeFormat('ru-RU', {dateStyle:'long', timeZone:'UTC'});
  const values = {
    HERO_CLASS: children ? 'hero-aside children-hero-aside' : 'hero-aside',
    SCORE: yandex.rating.toFixed(1), RATING_LABEL: reviewCountLabel(yandex.reviewCount),
    RATINGS: renderSourceRatings(ratings), DOCTOR_CONTROLS: controls('врачей'), REVIEW_CONTROLS: controls('отзывов'),
    DOCTOR_CARDS: loadDoctors().filter(d => d.publication.catalog).map(d => renderCard({...d, availabilityLabel:null}).replace('class="button doctor-book"', `class="button doctor-book"${d.publication.bookable ? ` data-book="${esc(d.name)}"` : ''}`)).join('\n'),
    REVIEW_CARDS: reviews.length ? reviews.map(card => `<article class="review-card review-card--imported"><h3>${esc(card.author || 'Автор не указан')}</h3><div class="review-meta${card.sourceUrl ? ' review-meta--source' : ''}"><time datetime="${card.date}">${esc((card.dateLabel || date.format(new Date(card.date)).replace(/\s*г\.$/, '')).replace(/^Опубликовано\s+/iu, ''))}</time>${card.sourceUrl ? ` <span class="review-source"><span aria-hidden="true">·</span> <a href="${esc(card.sourceUrl)}" target="_blank" rel="noopener noreferrer">ВКонтакте</a></span>` : ''}</div><p><span class="home-review-text">${esc(card.text || card.excerpt)}</span></p><template data-review-text>${esc(card.text || card.excerpt)}</template></article>`).join('\n') : '<p class="home-reviews-empty">Отзывы временно недоступны. Посмотреть их можно на площадках по ссылкам выше.</p>',
  };
  const section = name => fill(read('templates/next/' + name + '.html').trim(), values).replace(/[ \t]+$/gm, '');
  return {
    HOME_HERO_INFO: section('hero-info'),
    HOME_DOCTORS: section('doctor-deck'),
    HOME_REVIEWS: section('review-deck'),
    APPOINTMENT: homeAppointment(media, common),
  };
}
