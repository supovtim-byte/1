import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

// Run after the existing generators so both versions share current content,
// including the published review/rating snapshots. Never write to index.html.
export function renderHomeNew(home = read('dist/index.html')) {
  const take = (pattern, label) => {
    const match = home.match(pattern);
    assert.ok(match, `Missing homepage ${label}`);
    return match[0];
  };
  const section = id => take(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`), id);
  const head = take(/<head>[\s\S]*?<\/head>/, 'head')
    .replace(/\s*<(?:link[^>]*href="legacy-home-intro\.css[^>]*>|script[^>]*src="legacy-home-intro\.js[^>]*>[\s\S]*?<\/script>)/g, '')
    .replace(/<title>[\s\S]*?<\/title>/, '<title>Метелица 1 — промежуточный макет главной</title>')
    .replace('</head>', '  <link rel="stylesheet" href="home-new.css?v=20261201-drag">\n  <script src="home-new.js?v=20261201-drag" defer></script>\n  <script src="review-card-layout.js?v=20261201" defer></script>\n</head>');
  const header = take(/<header\b[\s\S]*?<\/header>/, 'header')
    .replace('href="lechenie-vo-sne.html">Лечение под наркозом</a>', 'href="lechenie-vo-sne.html">Лечение во сне</a>')
    .replace(/\s*<a class="header-telegram"[\s\S]*?<\/a>/, '');
  const hero = section('top').replace(/\s*<video class="legacy-hero-video[\s\S]*?<\/video>/, '');
  const controlsAtBottom = html => {
    const controls = html.match(/<div class="carousel-controls">[\s\S]*?<\/div>/)?.[0];
    assert.ok(controls, 'Missing carousel controls');
    return html.replace(controls, '').replace(/^[\t ]+$/gm, '').replace(/<a class="text-link deck-more"[^>]*>[\s\S]*?<\/a>/,
      more => `<div class="home-deck-footer">${more}${controls}</div>`);
  };
  const doctors = controlsAtBottom(section('doctors').replace(/\s*<p>Приём временно недоступен<\/p>/g, ''));
  // The new design places two source ratings beside the reviews heading.
  // Keep the real scores and counts from the shared snapshot, not Figma examples.
  const ratingCards = [...section('clinic-ratings').matchAll(/<li><a class="clinic-rating-card"[\s\S]*?<\/a><\/li>/g)]
    .map(match => match[0]).filter(card => /data-rating-source="(?:yandex|otzovik)"/.test(card))
    .map(card => card.replace(/class="clinic-rating-stars"/, 'class="home-rating-star"')
      .replace(/(<span class="home-rating-star"[^>]*aria-label="Рейтинг ([\d.]+) из 5"[^>]*><\/span>)/,
        '$1<span class="home-rating-score" aria-hidden="true">$2</span>'));
  assert.equal(ratingCards.length, 2, 'Missing source ratings for the review heading');
  const ratings = `<ul class="clinic-ratings-grid home-review-ratings" id="clinic-ratings" aria-label="Рейтинги клиники">${ratingCards.join('\n')}</ul>`;
  let reviews = section('reviews').replace(/<article class="review-card[^>]*>[\s\S]*?<\/article>/g, card => {
    const fullText = card.match(/<template data-review-text>([\s\S]*?)<\/template>/)?.[1];
    let updated = fullText ? card.replace(/<p>[\s\S]*?<\/p>/, () => `<p>${fullText}</p>`) : card;
    updated = updated.replace(/<p>([\s\S]*?)<\/p>/, (_, text) => `<p><span class="home-review-text">${text}</span></p>`);
    updated = updated.replace(/(<div class="review-meta">)[\s\S]*?(<\/div>)/, (meta, open, close) =>
      open + (meta.match(/<time\b[^>]*>[\s\S]*?<\/time>/)?.[0] ?? '') + close);
    return updated.replace(/(<article\b[^>]*>)/,
      '$1\n          <img class="home-review-photo" src="assets/review-photo.jpg" width="120" height="120" alt="Интерьер клиники «Метелица»" loading="lazy">');
  });
  if (!reviews.includes('class="review-card')) {
    reviews = reviews.replace('<!-- imported-reviews:end -->', '<!-- imported-reviews:end -->\n        <p class="home-reviews-empty">Отзывы появятся после обновления данных.</p>');
  }
  reviews = controlsAtBottom(reviews)
    .replace('85% клиентов приходят по рекомендации', 'Отзывы пациентов')
    .replace('<h2 id="reviews-title">Отзывы пациентов</h2>', `<h2 id="reviews-title">Отзывы пациентов</h2>${ratings}`);
  const contacts = section('contacts').replace(/<address>[\s\S]*?<\/address>/,
    '<address>Санкт-Петербург, БЦ «Обуховъ»,<br>пр. Обуховской Обороны, 271 Ж,<br>м. Обухово, м. Пролетарская</address>');
  const appointment = section('appointment').replace('assets/appointment-room.jpg', 'assets/visit.jpg')
    .replace('<span class="required-mark">*</span>', '<span class="required-mark" data-required-hint="Обязательное поле">*</span>');
  const values = {
    HEAD: head, HEADER: header, HERO: hero,
    MOBILE_RATING: take(/<a class="mobile-rating\b[\s\S]*?<\/a>/, 'mobile rating'),
    SERVICES: section('services'), DOCTORS: doctors,
    REVIEWS: reviews, FAQ: section('faq'), CONTACTS: contacts,
    APPOINTMENT: appointment,
    FOOTER: take(/<footer\b[\s\S]*?<\/footer>/, 'footer'),
    DIALOGS: home.slice(home.indexOf('  <div class="mobile-actions mobile-dock"'), home.indexOf('</body>')).trimEnd(),
  };
  assert.ok(values.DIALOGS.includes('id="appointment-dialog"'), 'Missing shared dialogs');
  const result = read('templates/home-new.html').replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    assert.ok(Object.hasOwn(values, key), `Unknown home template slot: ${key}`);
    return values[key];
  });
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result), 'Unexpanded template slot');
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'), 'Supported option: --check');
  const target = path.join(root, 'dist/index-new.html');
  const result = renderHomeNew();
  if (process.argv.includes('--check')) {
    assert.ok(fs.existsSync(target) && fs.readFileSync(target, 'utf8') === result, 'Regenerate new homepage: npm run build');
  } else fs.writeFileSync(target, result);
  console.log(`${process.argv.includes('--check') ? 'Verified' : 'Generated'} separate homepage index-new.html.`);
}
