import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadDoctors, renderCard, readImportedReviews, escapeHtml as esc } from './generate-doctors.mjs';
import { nextComponents, renderSourceRatings, mergeRatingSnapshot, reviewCountLabel, fill } from './next-components.mjs';
import { nextServiceRoutes } from './next-service-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const controls = name => `<div class="carousel-controls" aria-label="Прокрутка ${name}"><button class="icon-button" type="button" data-prev aria-label="Назад"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button><button class="icon-button" type="button" data-next aria-label="Вперёд"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button></div>`;

const sameReview = (card, key) => card.author === key.author && card.date === key.date;
export function selectHomeReviews(cards, content) {
  if (Array.isArray(content.curatedReviews)) return content.curatedReviews;
  const priority = content.reviewPriority.map(key => cards.find(card => sameReview(card, key))).filter(Boolean);
  const recent = cards.filter(card => !priority.includes(card));
  return [...priority, ...recent].slice(0, 12).filter(card => !content.reviewExcluded.some(key => sameReview(card, key)));
}

function renderCareCards(cards) {
  const lines = text => esc(text).replaceAll('\n', '<br>');
  return cards.map(card => {
    const caption = card.value ? '<figcaption><strong>' + esc(card.value) + '</strong><p>' + lines(card.description) + '</p><small>' + lines(card.note) + '</small></figcaption>' : '';
    return '<figure class="home-care-card' + (card.value ? ' home-care-stat' : '') + ' care-' + esc(card.id) + '"' + (card.desktopOnly ? ' data-care-desktop-only' : '') + '><img src="' + esc(card.image) + '" width="402" height="512" alt="' + esc(card.alt || '') + '" loading="lazy">' + caption + '</figure>';
  }).join('\n        ');
}

export function renderHomeFigma() {
  const content = json('data/metelitsa-2-home.json');
  const media = json('data/metelitsa-2-media.json');
  const configuredRatings = json('data/clinic-ratings.json').sources;
  const ratings = fs.existsSync(path.join(root, 'dist/clinic-ratings.json')) ? mergeRatingSnapshot(configuredRatings, json('dist/clinic-ratings.json')) : configuredRatings;
  const yandex = ratings.find(r => r.id === 'yandex');
  const imported = readImportedReviews(fs.existsSync(path.join(root, 'dist/reviews.json')) ? json('dist/reviews.json') : null);
  const reviews = selectHomeReviews(imported.get('clinic') ?? [], content);
  const date = new Intl.DateTimeFormat('ru-RU', {dateStyle:'long', timeZone:'UTC'});
  const values = {
    ...nextComponents(media),
    VIDEO: esc(media.hero.video), POSTER: esc(media.hero.poster), AWARD: esc(media.care.award), SCORE: yandex.rating.toFixed(1), RATING_LABEL: reviewCountLabel(yandex.reviewCount),
    RATINGS: renderSourceRatings(ratings), DOCTOR_CONTROLS: controls('врачей'), REVIEW_CONTROLS: controls('отзывов'),
    DOCTOR_CARDS: loadDoctors().filter(d => d.publication.catalog).map(d => renderCard({...d, availabilityLabel:null}).replace('class="button doctor-book"', `class="button doctor-book"${d.publication.bookable ? ` data-book="${esc(d.name)}"` : ''}`)).join('\n'),
    REVIEW_CARDS: reviews.length ? reviews.map(card => `<article class="review-card review-card--imported"><h3>${esc(card.author || 'Автор не указан')}</h3><div class="review-meta"><time datetime="${card.date}">${esc(card.dateLabel || date.format(new Date(card.date)).replace(/\s*г\.$/, ''))}</time>${card.sourceUrl ? ` · <a href="${esc(card.sourceUrl)}" target="_blank" rel="noopener noreferrer">ВКонтакте</a>` : ''}</div><p><span class="home-review-text">${esc(card.text || card.excerpt)}</span></p><template data-review-text>${esc(card.text || card.excerpt)}</template></article>`).join('\n') : '<p class="home-reviews-empty">Отзывы временно недоступны. Посмотреть их можно на площадках по ссылкам выше.</p>',
    SERVICE_OPTIONS: content.services.map((s, i) => `<li><a class="service-option${i ? '' : ' is-current'}" href="${s.href}" data-service="${s.id}"><img class="service-card-photo" src="${s.mobileImage || s.image}" alt="" loading="lazy"><span>${esc(s.label)}</span><img class="service-arrow" src="assets/service-arrow.svg" width="16" height="16" alt=""></a></li>`).join('\n'),
    SERVICE_IMAGES: content.services.map((s, i) => `<img class="cover${i ? '' : ' is-current'}" data-service-image="${s.id}" src="${s.image}" alt="" loading="lazy">`).join('\n'),
    FAQ_ITEMS: ['Desktop','Mobile'].map(view => `<div class="faq-list faq-list-${view.toLowerCase()}">${content.faqOrder.map(id => { const f = content.faq[id]; return `<details name="clinic-faq-${view.toLowerCase()}"><summary>${esc(f.question)}<span class="faq-icon" aria-hidden="true"></span></summary><p>${f.answer}</p></details>`; }).join('')}</div>`).join(''),
  };
  const tabletPhoto = media.appointment.tablet;
  assert.ok(fs.statSync(path.join(root, 'dist', tabletPhoto.image)).size > 0, 'Missing tablet appointment photo');
  values.APPOINTMENT = values.APPOINTMENT.replace('</section>', `<div class="home-appointment-tablet"><img src="${esc(tabletPhoto.image)}" width="${tabletPhoto.width}" height="${tabletPhoto.height}" alt="${esc(tabletPhoto.alt)}" loading="lazy"></div></section>`);
  // The shared care template is also used by Metelitsa 1; override its copy and cards here only.
  const result = fill(read('templates/home-figma.html'), values).replace(/(<div class="home-care-copy"><h2[^>]*>[\s\S]*?<\/h2><p>)[\s\S]*?(<\/p><\/div>)/, (_, start, end) => start + esc(content.careCopy).replaceAll('\n\n', '</p><p class="home-care-continuation">') + end).replace(/<div class="home-care-strip">[\s\S]*?(?=<\/div><\/div>)/, () => '<div class="home-care-strip" data-care-expanded>\n        ' + renderCareCards(content.careCards) + '\n      ').replace(/[ \t]+$/gm, '');
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result), 'Unexpanded template slot');
  return nextServiceRoutes(result, {optimizeDoctors:false}).replaceAll('href="uslugi-i-ceny.html"', 'href="uslugi-i-ceny-figma.html"');
}
// Keep the shared renderer unchanged for other pages; optimize only the published homepage.
export function renderOptimizedHomeFigma() {
  const photos = json('data/metelitsa-2-home-images.json');
  return renderHomeFigma().replace(/\bsrc="([^"]+)"/g, (attr, src) => photos[src] ? `src="${photos[src]}"` : attr);
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'), 'Supported option: --check');
  const result = renderOptimizedHomeFigma();
  if (process.argv.includes('--check')) assert.equal(read('dist/index-figma.html'), result, 'Regenerate Figma homepage: npm run build');
  else fs.writeFileSync(path.join(root, 'dist/index-figma.html'), result);
  console.log(`${process.argv.includes('--check') ? 'Verified' : 'Generated'} isolated homepage index-figma.html.`);
}
